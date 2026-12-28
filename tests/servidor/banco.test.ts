import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, test } from 'vitest';
import { criarBanco } from '../../src/servidor/banco';

let relogio: Date;
const agora = () => relogio;
const passar = (minutos: number) => (relogio = new Date(relogio.getTime() + minutos * 60_000));
const DIA = 24 * 60;

const banco = criarBanco(env.DB, { agora, dono: { github: '100', nome: 'Victor Machado' } });

const ana = { provedor: 'github', externo: '1', nome: 'Ana', foto: 'https://fotos.exemplo/ana.png' } as const;
const bia = { provedor: 'google', externo: '2', nome: 'Bia', foto: null } as const;
const dono = { provedor: 'github', externo: '100', nome: 'Nome do GitHub', foto: null } as const;

async function conta(pessoa: Parameters<typeof banco.entrar>[0]) {
  const encontrada = await banco.contaPorSessao(await banco.entrar(pessoa));
  if (!encontrada) throw new Error('sem conta');
  return encontrada;
}
async function comentar(contaId: string, texto: string, paiId: string | null = null, artigo = 'pedido') {
  passar(1);
  const novo = await banco.comentar({ artigo, contaId, texto, paiId });
  if (!novo) throw new Error('não comentou');
  return novo;
}
const conversa = async () => (await banco.listar('pedido', null)).map(({ texto, autor }) => [texto, autor?.nome ?? null]);
const linhas = async (tabela: string) =>
  (await env.DB.prepare(`SELECT COUNT(*) AS total FROM ${tabela}`).first<{ total: number }>())?.total;

beforeEach(() => {
  relogio = new Date('2027-01-10T12:00:00Z');
});

describe('contas e sessões', () => {
  test('entrar de novo atualiza nome e foto e não cria outra conta', async () => {
    const primeira = await conta(ana);
    const segunda = await conta({ ...ana, nome: 'Ana Lima', foto: null });
    expect(segunda).toEqual({ id: primeira.id, nome: 'Ana Lima', foto: null, papel: 'leitor' });
    expect(await linhas('contas')).toBe(1);
  });

  test('o mesmo número em provedores diferentes são contas diferentes', async () => {
    expect((await conta(ana)).id).not.toBe((await conta({ ...ana, provedor: 'google' })).id);
  });

  test('só a conta do GitHub do dono é dono, e usa o nome do site', async () => {
    expect(await conta(dono)).toMatchObject({ papel: 'dono', nome: 'Victor Machado' });
    expect(await conta({ ...dono, provedor: 'google' })).toMatchObject({ papel: 'leitor', nome: 'Nome do GitHub' });
  });

  test('a sessão vence em 30 dias, e entrar apaga as vencidas', async () => {
    const token = await banco.entrar(ana);
    passar(30 * DIA - 1);
    expect(await banco.contaPorSessao(token)).not.toBeNull();
    passar(2);
    expect(await banco.contaPorSessao(token)).toBeNull();
    await banco.entrar(bia);
    expect(await linhas('sessoes')).toBe(1);
  });

  test('sair encerra só aquela sessão', async () => {
    const [celular, computador] = [await banco.entrar(ana), await banco.entrar(ana)];
    await banco.sair(celular);
    expect(await banco.contaPorSessao(celular)).toBeNull();
    expect(await banco.contaPorSessao(computador)).not.toBeNull();
  });

  test('o banco não guarda o token', async () => {
    const token = await banco.entrar(ana);
    expect(token).toMatch(/^[\w-]{43}$/);
    const { results } = await env.DB.prepare('SELECT * FROM sessoes').all();
    expect(JSON.stringify(results)).not.toContain(token);
  });
});

describe('comentários', () => {
  test('lista só os comentários do artigo, do mais antigo ao mais novo', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    const primeiro = await comentar(a.id, 'primeiro');
    await comentar(b.id, 'segundo');
    await comentar(b.id, 'resposta 1', primeiro.id);
    await comentar(a.id, 'resposta 2', primeiro.id);
    await comentar(a.id, 'em outro artigo', null, 'outro');
    expect((await conversa()).map(([texto]) => texto)).toEqual(['primeiro', 'segundo', 'resposta 1', 'resposta 2']);
  });

  test('mostra autor, data e o que é meu', async () => {
    const [a, d] = [await conta(ana), await conta(dono)];
    const novo = await comentar(a.id, 'oi');
    await comentar(d.id, 'olá');
    expect(novo).toEqual({
      id: expect.any(String),
      paiId: null,
      texto: 'oi',
      criadoEm: '2027-01-10T12:01:00.000Z',
      autor: { nome: 'Ana', foto: 'https://fotos.exemplo/ana.png', dono: false },
      meu: true,
      curtidas: { total: 0, minha: false },
    });
    const [oi, ola] = await banco.listar('pedido', d.id);
    expect(oi).toEqual({ ...novo, meu: false });
    expect(ola).toMatchObject({ autor: { nome: 'Victor Machado', dono: true }, meu: true });
  });

  test('não responde a outro artigo, nem ao que foi excluído', async () => {
    const a = await conta(ana);
    const pai = await comentar(a.id, 'pai');
    await comentar(a.id, 'resposta', pai.id);
    const outro = await comentar(a.id, 'outro', null, 'outro');
    await banco.excluir(pai.id);
    for (const paiId of [outro.id, pai.id, 'inexistente']) {
      expect(await banco.comentar({ artigo: 'pedido', contaId: a.id, texto: 'x', paiId })).toBeNull();
    }
  });

  test('excluir sem respostas apaga a linha', async () => {
    const a = await conta(ana);
    await banco.excluir((await comentar(a.id, 'oi')).id);
    expect(await linhas('comentarios')).toBe(0);
  });

  test('excluir com respostas guarda o lugar, até a última resposta sair', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    const pai = await comentar(a.id, 'pai');
    const resposta = await comentar(b.id, 'resposta', pai.id);
    await banco.excluir(pai.id);
    expect(await conversa()).toEqual([[null, null], ['resposta', 'Bia']]);
    expect(await banco.buscar(pai.id, a.id)).toBeNull();
    await banco.excluir(resposta.id);
    expect(await linhas('comentarios')).toBe(0);
  });

  test('responde em qualquer nível', async () => {
    const a = await conta(ana);
    let paiId: string | null = null;
    for (let nivel = 0; nivel < 12; nivel++) {
      const novo = await comentar(a.id, `nível ${nivel}`, paiId);
      expect(novo.paiId).toBe(paiId);
      paiId = novo.id;
    }
    expect(await banco.listar('pedido', null)).toHaveLength(12);
  });

  test('lugares vazios em sequência ficam só enquanto houver uma resposta no ar abaixo deles', async () => {
    const a = await conta(ana);
    const um = await comentar(a.id, '1');
    const dois = await comentar(a.id, '2', um.id);
    const tres = await comentar(a.id, '3', dois.id);
    const lado = await comentar(a.id, 'ao lado', um.id);
    await banco.excluir(dois.id);
    await banco.excluir(um.id);
    expect((await banco.listar('pedido', null)).map(({ texto }) => texto)).toEqual([null, null, '3', 'ao lado']);
    await banco.excluir(tres.id);
    expect((await banco.listar('pedido', null)).map(({ texto }) => texto)).toEqual([null, 'ao lado']);
    await banco.excluir(lado.id);
    expect(await banco.listar('pedido', null)).toEqual([]);
  });

  test('diz de quem é o comentário', async () => {
    const [a, d] = [await conta(ana), await conta(dono)];
    const { id } = await comentar(a.id, 'oi');
    expect(await banco.buscar(id, a.id)).toEqual({ artigo: 'pedido', contaId: a.id, meu: true, doDono: false });
    expect(await banco.buscar((await comentar(d.id, 'olá')).id, a.id)).toMatchObject({ meu: false, doDono: true });
  });
});

describe('limite por hora', () => {
  test('conta a última hora, mesmo que a pessoa exclua', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    await comentar(a.id, 'um');
    passar(30);
    await banco.excluir((await comentar(a.id, 'dois')).id);
    await comentar(b.id, 'de outra pessoa');
    expect(await banco.contarNaUltimaHora(a.id, 'comentar')).toBe(2);
    expect(await banco.contarNaUltimaHora(a.id, 'denunciar')).toBe(0);
    passar(29);
    expect(await banco.contarNaUltimaHora(a.id, 'comentar')).toBe(1);
  });
});

test('a mesma pessoa denuncia um comentário uma vez só', async () => {
  const [a, b] = [await conta(ana), await conta(bia)];
  const { id } = await comentar(a.id, 'oi');
  expect(await banco.denunciar(id, b.id)).toBe(true);
  expect(await banco.denunciar(id, b.id)).toBe(false);
  expect(await banco.contarNaUltimaHora(b.id, 'denunciar')).toBe(1);
});

describe('curtidas', () => {
  test('cada conta vale uma, e dá para desfazer', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    expect(await banco.curtirTexto('pedido', a.id, true)).toEqual({ total: 1, minha: true });
    expect(await banco.curtirTexto('pedido', a.id, true)).toEqual({ total: 1, minha: true });
    expect(await banco.curtirTexto('pedido', b.id, true)).toEqual({ total: 2, minha: true });
    expect(await banco.curtidasDoTexto('pedido', null)).toEqual({ total: 2, minha: false });
    expect(await banco.curtidasDoTexto('outro', a.id)).toEqual({ total: 0, minha: false });
    expect(await banco.curtirTexto('pedido', a.id, false)).toEqual({ total: 1, minha: false });
    expect(await banco.curtirTexto('pedido', a.id, false)).toEqual({ total: 1, minha: false });
  });

  test('a lista traz as curtidas de cada comentário', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    const { id } = await comentar(a.id, 'oi');
    await comentar(a.id, 'olá');
    expect(await banco.curtirComentario(id, b.id, true)).toEqual({ total: 1, minha: true });
    const curtidas = async (contaId: string | null) => (await banco.listar('pedido', contaId)).map((um) => um.curtidas);
    expect(await curtidas(b.id)).toEqual([{ total: 1, minha: true }, { total: 0, minha: false }]);
    expect(await curtidas(null)).toEqual([{ total: 1, minha: false }, { total: 0, minha: false }]);
    expect(await banco.curtirComentario(id, b.id, false)).toEqual({ total: 0, minha: false });
  });

  test('o comentário que sai leva as curtidas, mesmo quando guarda o lugar das respostas', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    const pai = await comentar(a.id, 'pai');
    await comentar(b.id, 'resposta', pai.id);
    await banco.curtirComentario(pai.id, b.id, true);
    await banco.excluir(pai.id);
    expect(await linhas('curtidas_de_comentarios')).toBe(0);
    expect(await banco.curtirComentario(pai.id, b.id, true)).toEqual({ total: 0, minha: false });
    expect(await banco.curtirComentario('inexistente', b.id, true)).toEqual({ total: 0, minha: false });
  });

  test('apagar a conta apaga as curtidas que a pessoa deu e as dos comentários dela', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    const [daAna, daBia] = [await comentar(a.id, 'da Ana'), await comentar(b.id, 'da Bia')];
    await comentar(b.id, 'resposta', daAna.id);
    await banco.curtirComentario(daAna.id, b.id, true);
    await banco.curtirComentario(daBia.id, a.id, true);
    await banco.curtirTexto('pedido', a.id, true);
    await banco.curtirTexto('pedido', b.id, true);
    await banco.apagarConta(a.id);
    expect(await linhas('curtidas_de_comentarios')).toBe(0);
    expect(await banco.curtidasDoTexto('pedido', b.id)).toEqual({ total: 1, minha: true });
  });
});

describe('banir', () => {
  test('mantém ou apaga os comentários, e dá para desfazer', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    await comentar(a.id, 'da Ana');
    await comentar(b.id, 'da Bia');
    await banco.banir(a.id, { apagar: false });
    expect(await conversa()).toEqual([['da Ana', 'Ana'], ['da Bia', 'Bia']]);
    await banco.banir(a.id, { apagar: true });
    expect(await conversa()).toEqual([['da Bia', 'Bia']]);
    expect((await conta(ana)).papel).toBe('banido');

    const lista = await banco.banidos();
    expect(lista).toEqual([{ id: expect.any(String), nome: 'Ana', provedor: 'github', banidoEm: relogio.toISOString() }]);
    await banco.desbanir(lista[0].id);
    expect((await conta(ana)).papel).toBe('leitor');
  });
});

describe('apagar a conta', () => {
  test('remove tudo da pessoa e mantém a conversa dos outros', async () => {
    const [a, b] = [await conta(ana), await conta(bia)];
    const pai = await comentar(a.id, 'pai da Ana');
    await comentar(b.id, 'resposta da Bia', pai.id);
    await comentar(a.id, 'resposta da Ana', pai.id);
    await comentar(a.id, 'solto da Ana');
    const daBia = await comentar(b.id, 'da Bia');
    await comentar(a.id, 'última resposta', daBia.id);
    await banco.denunciar(daBia.id, a.id);

    await banco.apagarConta(a.id);

    expect(await conversa()).toEqual([[null, null], ['resposta da Bia', 'Bia'], ['da Bia', 'Bia']]);
    expect([await linhas('contas'), await linhas('sessoes'), await linhas('denuncias')]).toEqual([1, 1, 0]);
    expect(await banco.contarNaUltimaHora(a.id, 'comentar')).toBe(0);
  });

  test('o banimento continua valendo, só com o identificador', async () => {
    const a = await conta(ana);
    await banco.banir(a.id, { apagar: false });
    await banco.apagarConta(a.id);
    expect(await banco.banidos()).toMatchObject([{ nome: null, provedor: 'github' }]);
    const { results } = await env.DB.prepare('SELECT * FROM banidos').all();
    expect(JSON.stringify(results)).not.toContain('Ana');
    expect((await conta(ana)).papel).toBe('banido');
  });
});
