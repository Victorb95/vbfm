import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import type { Banido, Comentario, Conta, Curtidas, Papel, Provedor } from '../comentarios/tipos';

export const DIAS_DE_SESSAO = 30;

type Pessoa = { provedor: Provedor; externo: string; nome: string; foto: string | null };
type Envio = 'comentar' | 'denunciar';
type Opcoes = { dono: { github: string; nome: string }; agora?: () => Date };

type LinhaDeComentario = {
  id: string;
  pai_id: string | null;
  texto: string | null;
  criado_em: string;
  conta_id: string | null;
  nome: string | null;
  foto: string | null;
  provedor: Provedor | null;
  externo: string | null;
} & LinhaDeCurtidas;

type LinhaDeCurtidas = { total: number; minha: number };

/** O primeiro valor é a conta de quem lê. */
const COMENTARIO = `
  SELECT c.id, c.pai_id, c.texto, c.criado_em, c.conta_id, a.nome, a.foto, a.provedor, a.externo,
    (SELECT COUNT(*) FROM curtidas_de_comentarios WHERE comentario_id = c.id) AS total,
    EXISTS (SELECT 1 FROM curtidas_de_comentarios WHERE comentario_id = c.id AND conta_id = ?1) AS minha
  FROM comentarios c
  LEFT JOIN contas a ON a.id = c.conta_id`;

/** Um lugar vazio só existe para segurar respostas. Fica se houver algum comentário no ar abaixo dele, em qualquer nível. */
const LIMPAR = `
  DELETE FROM comentarios WHERE removido_em IS NOT NULL AND id NOT IN (
    WITH RECURSIVE ficam (id, pai_id) AS (
      SELECT id, pai_id FROM comentarios WHERE removido_em IS NULL
      UNION
      SELECT c.id, c.pai_id FROM comentarios c JOIN ficam f ON c.id = f.pai_id
    )
    SELECT id FROM ficam
  )`;

export function criarBanco(d1: D1Database, { dono, agora = () => new Date() }: Opcoes) {
  const instante = (minutos = 0) => new Date(agora().getTime() + minutos * 60_000).toISOString();
  const sql = (texto: string, ...valores: (string | null)[]) => d1.prepare(texto).bind(...valores);
  const ehDono = (provedor: string | null, externo: string | null) => provedor === 'github' && externo === dono.github;

  const removerDaConta = (contaId: string) => [
    sql('DELETE FROM denuncias WHERE comentario_id IN (SELECT id FROM comentarios WHERE conta_id = ?)', contaId),
    sql('DELETE FROM curtidas_de_comentarios WHERE comentario_id IN (SELECT id FROM comentarios WHERE conta_id = ?)', contaId),
    sql('UPDATE comentarios SET texto = NULL, conta_id = NULL, removido_em = ? WHERE conta_id = ?', instante(), contaId),
    sql(LIMPAR),
  ];

  const montar = (linha: LinhaDeComentario, contaId: string | null): Comentario => {
    const doDono = ehDono(linha.provedor, linha.externo);
    return {
      id: linha.id,
      paiId: linha.pai_id,
      texto: linha.texto,
      criadoEm: linha.criado_em,
      autor: linha.nome === null ? null : { nome: doDono ? dono.nome : linha.nome, foto: linha.foto, dono: doDono },
      meu: linha.conta_id !== null && linha.conta_id === contaId,
      curtidas: montarCurtidas(linha),
    };
  };

  const contarCurtidasDoTexto = (artigo: string, contaId: string | null) =>
    sql('SELECT COUNT(*) AS total, COALESCE(MAX(conta_id = ?2), 0) AS minha FROM curtidas_de_textos WHERE artigo = ?1', artigo, contaId);

  /** Muda e conta na mesma ida ao banco. */
  const mudarCurtida = async (mudanca: D1PreparedStatement, contagem: D1PreparedStatement): Promise<Curtidas> => {
    const [, { results }] = await d1.batch<LinhaDeCurtidas>([mudanca, contagem]);
    return montarCurtidas(results[0]);
  };

  return {
    /** Cria ou atualiza a conta e devolve o token da sessão, que só vai para o cookie. */
    async entrar({ provedor, externo, nome, foto }: Pessoa): Promise<string> {
      const token = base64url(crypto.getRandomValues(new Uint8Array(32)));
      await d1.batch([
        sql('DELETE FROM sessoes WHERE expira_em <= ?', instante()),
        sql(
          `INSERT INTO contas (id, provedor, externo, nome, foto, criada_em) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (provedor, externo) DO UPDATE SET nome = excluded.nome, foto = excluded.foto`,
          crypto.randomUUID(),
          provedor,
          externo,
          nome,
          foto,
          instante(),
        ),
        sql(
          'INSERT INTO sessoes (resumo, conta_id, expira_em) SELECT ?, id, ? FROM contas WHERE provedor = ? AND externo = ?',
          await resumir(token),
          instante(DIAS_DE_SESSAO * 24 * 60),
          provedor,
          externo,
        ),
      ]);
      return token;
    },

    async sair(token: string): Promise<void> {
      await sql('DELETE FROM sessoes WHERE resumo = ?', await resumir(token)).run();
    },

    async contaPorSessao(token: string): Promise<Conta | null> {
      const linha = await sql(
        `SELECT a.id, a.nome, a.foto, a.provedor, a.externo, b.id AS banido
         FROM sessoes s
         JOIN contas a ON a.id = s.conta_id
         LEFT JOIN banidos b ON b.provedor = a.provedor AND b.externo = a.externo
         WHERE s.resumo = ? AND s.expira_em > ?`,
        await resumir(token),
        instante(),
      ).first<{ id: string; nome: string; foto: string | null; provedor: Provedor; externo: string; banido: string | null }>();
      if (!linha) return null;
      const doDono = ehDono(linha.provedor, linha.externo);
      const papel: Papel = doDono ? 'dono' : linha.banido ? 'banido' : 'leitor';
      return { id: linha.id, nome: doDono ? dono.nome : linha.nome, foto: linha.foto, papel };
    },

    async apagarConta(contaId: string): Promise<void> {
      await d1.batch([...removerDaConta(contaId), sql('DELETE FROM contas WHERE id = ?', contaId)]);
    },

    /** Do mais antigo ao mais novo. */
    async listar(artigo: string, contaId: string | null): Promise<Comentario[]> {
      const { results } = await sql(`${COMENTARIO} WHERE c.artigo = ?2 ORDER BY c.criado_em, c.rowid`, contaId, artigo).all<LinhaDeComentario>();
      return results.map((linha) => montar(linha, contaId));
    },

    /** Devolve nulo se o comentário respondido saiu ou se a conta foi banida. A checagem vai junto com a gravação. */
    async comentar(novo: { artigo: string; contaId: string; texto: string; paiId: string | null }): Promise<Comentario | null> {
      const id = crypto.randomUUID();
      const quando = instante();
      const [gravado] = await d1.batch([
        sql(
          `INSERT INTO comentarios (id, artigo, pai_id, conta_id, texto, criado_em)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6
           WHERE (?3 IS NULL OR EXISTS (
             SELECT 1 FROM comentarios WHERE id = ?3 AND artigo = ?2 AND removido_em IS NULL
           )) AND NOT EXISTS (
             SELECT 1 FROM contas a JOIN banidos b ON b.provedor = a.provedor AND b.externo = a.externo WHERE a.id = ?4
           )`,
          id,
          novo.artigo,
          novo.paiId,
          novo.contaId,
          novo.texto,
          quando,
        ),
        sql(
          "INSERT INTO envios (conta_id, acao, criado_em) SELECT ?1, 'comentar', ?2 WHERE EXISTS (SELECT 1 FROM comentarios WHERE id = ?3)",
          novo.contaId,
          quando,
          id,
        ),
      ]);
      if (gravado.meta.changes === 0) return null;
      const linha = await sql(`${COMENTARIO} WHERE c.id = ?2`, novo.contaId, id).first<LinhaDeComentario>();
      return linha && montar(linha, novo.contaId);
    },

    /** De quem é um comentário que ainda está no ar. */
    async buscar(id: string, contaId: string) {
      const linha = await sql(
        `SELECT c.artigo, c.conta_id, a.provedor, a.externo FROM comentarios c
         JOIN contas a ON a.id = c.conta_id WHERE c.id = ?`,
        id,
      ).first<{ artigo: string; conta_id: string; provedor: Provedor; externo: string }>();
      if (!linha) return null;
      return {
        artigo: linha.artigo,
        contaId: linha.conta_id,
        meu: linha.conta_id === contaId,
        doDono: ehDono(linha.provedor, linha.externo),
      };
    },

    async excluir(id: string): Promise<void> {
      await d1.batch([
        sql('DELETE FROM denuncias WHERE comentario_id = ?', id),
        sql('DELETE FROM curtidas_de_comentarios WHERE comentario_id = ?', id),
        sql('UPDATE comentarios SET texto = NULL, conta_id = NULL, removido_em = ? WHERE id = ? AND removido_em IS NULL', instante(), id),
        sql(LIMPAR),
      ]);
    },

    async curtidasDoTexto(artigo: string, contaId: string | null): Promise<Curtidas> {
      return montarCurtidas((await contarCurtidasDoTexto(artigo, contaId).first<LinhaDeCurtidas>())!);
    },

    async curtirTexto(artigo: string, contaId: string, curtir: boolean): Promise<Curtidas> {
      const mudanca = curtir
        ? 'INSERT OR IGNORE INTO curtidas_de_textos (artigo, conta_id) VALUES (?, ?)'
        : 'DELETE FROM curtidas_de_textos WHERE artigo = ? AND conta_id = ?';
      return mudarCurtida(sql(mudanca, artigo, contaId), contarCurtidasDoTexto(artigo, contaId));
    },

    /** Não curte o que saiu enquanto a pessoa lia. A checagem vai junto com a gravação. */
    async curtirComentario(id: string, contaId: string, curtir: boolean): Promise<Curtidas> {
      const mudanca = curtir
        ? `INSERT OR IGNORE INTO curtidas_de_comentarios (comentario_id, conta_id)
           SELECT id, ?2 FROM comentarios WHERE id = ?1 AND removido_em IS NULL`
        : 'DELETE FROM curtidas_de_comentarios WHERE comentario_id = ?1 AND conta_id = ?2';
      return mudarCurtida(
        sql(mudanca, id, contaId),
        sql(
          'SELECT COUNT(*) AS total, COALESCE(MAX(conta_id = ?2), 0) AS minha FROM curtidas_de_comentarios WHERE comentario_id = ?1',
          id,
          contaId,
        ),
      );
    },

    /** Quantas vezes a conta enviou na última hora, contando o que já excluiu. Aproveita para esquecer os envios antigos. */
    async contarNaUltimaHora(contaId: string, acao: Envio): Promise<number> {
      const [, contagem] = await d1.batch<{ total: number }>([
        sql('DELETE FROM envios WHERE criado_em <= ?', instante(-60)),
        sql('SELECT COUNT(*) AS total FROM envios WHERE conta_id = ? AND acao = ?', contaId, acao),
      ]);
      return contagem.results[0].total;
    },

    /** Devolve falso se a pessoa já tinha denunciado este comentário. */
    async denunciar(comentarioId: string, contaId: string): Promise<boolean> {
      const quando = instante();
      const { meta } = await sql(
        'INSERT OR IGNORE INTO denuncias (comentario_id, conta_id, criada_em) VALUES (?, ?, ?)',
        comentarioId,
        contaId,
        quando,
      ).run();
      if (meta.changes === 0) return false;
      await sql("INSERT INTO envios (conta_id, acao, criado_em) VALUES (?, 'denunciar', ?)", contaId, quando).run();
      return true;
    },

    async banir(contaId: string, { apagar }: { apagar: boolean }): Promise<void> {
      await d1.batch([
        sql(
          'INSERT OR IGNORE INTO banidos (id, provedor, externo, banido_em) SELECT ?, provedor, externo, ? FROM contas WHERE id = ?',
          crypto.randomUUID(),
          instante(),
          contaId,
        ),
        ...(apagar ? removerDaConta(contaId) : []),
      ]);
    },

    async desbanir(id: string): Promise<void> {
      await sql('DELETE FROM banidos WHERE id = ?', id).run();
    },

    async banidos(): Promise<Banido[]> {
      const { results } = await sql(
        `SELECT b.id, a.nome, b.provedor, b.banido_em AS banidoEm FROM banidos b
         LEFT JOIN contas a ON a.provedor = b.provedor AND a.externo = b.externo
         ORDER BY b.banido_em DESC`,
      ).all<Banido>();
      return results;
    },
  };
}

export type Banco = ReturnType<typeof criarBanco>;

const montarCurtidas = ({ total, minha }: LinhaDeCurtidas): Curtidas => ({ total, minha: minha === 1 });

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

async function resumir(token: string): Promise<string> {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
}
