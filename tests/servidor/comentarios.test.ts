import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Comentario } from '../../src/comentarios/tipos';
import { ambiente, ana, banco, bia, dono, pedir } from './ajuda';

const cadu = { provedor: 'github', externo: '3', nome: 'Cadu', foto: null } as const;
const EMAIL_DO_DONO = 'dono@exemplo.com';

let enviados: { from: unknown; to: unknown; subject: string; text: string }[];
let robo: () => Promise<Response>;
let verificados: string[];
let ligado: ReturnType<typeof ambiente>;

beforeEach(() => {
  enviados = [];
  verificados = [];
  robo = async () => Response.json({ success: true });
  ligado = ambiente({
    TURNSTILE_SECRET_KEY: 'segredo-robo',
    EMAIL_AVISO: EMAIL_DO_DONO,
    EMAIL: {
      async send(mensagem) {
        enviados.push(mensagem);
        return { messageId: '1' };
      },
    },
  });
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada, opcoes) => {
    const pedido = new Request(entrada as RequestInfo, opcoes);
    if (pedido.url !== 'https://challenges.cloudflare.com/turnstile/v0/siteverify') throw new Error(`Inesperado: ${pedido.url}`);
    verificados.push(await pedido.text());
    return robo();
  });
});
afterEach(() => void vi.restoreAllMocks());

const CONVERSA = '/api/artigos/pedido/comentarios';

async function comentar(token: string | undefined, corpo: unknown, caminho = CONVERSA) {
  const resposta = await pedir('POST', caminho, { token, corpo, ambiente: ligado });
  return { status: resposta.status, corpo: (await resposta.json()) as Comentario & { erro?: string } };
}
const oi = { texto: 'oi', robo: 'ficha' };
const chamar = async (metodo: string, caminho: string, token?: string) =>
  (await pedir(metodo, caminho, { token, ambiente: ligado })).status;
const conversa = () => banco.listar('pedido', null);

async function banida() {
  const token = await banco.entrar(cadu);
  await banco.banir((await banco.contaPorSessao(token))!.id, { apagar: false });
  return token;
}

describe('comentar', () => {
  test('a recusa vem na língua da página', async () => {
    const token = await banida();
    const resposta = await pedir('POST', CONVERSA, { token, corpo: oi, ambiente: ligado, idioma: 'en' });
    expect(await resposta.json()).toEqual({ erro: 'Your account can no longer comment or like on this site.' });
    const emEspanhol = await pedir('POST', CONVERSA, { token, corpo: oi, ambiente: ligado, idioma: 'es' });
    expect(await emEspanhol.json()).toEqual({ erro: 'Tu cuenta ya no puede comentar ni dar me gusta en este sitio.' });
  });

  test('quem é banido enquanto envia não publica', async () => {
    const token = await banco.entrar(ana);
    const { id } = (await banco.contaPorSessao(token))!;
    robo = async () => {
      await banco.banir(id, { apagar: true });
      return Response.json({ success: true });
    };
    expect(await comentar(token, oi)).toMatchObject({ status: 403, corpo: { erro: 'Sua conta não pode mais comentar nem curtir neste site.' } });
    expect(await conversa()).toEqual([]);
  });

  test('publica na hora e devolve o comentário', async () => {
    const { status, corpo } = await comentar(await banco.entrar(ana), { texto: '  Discordo.\nNo meu caso…  ', robo: 'ficha' });
    expect(status).toBe(201);
    expect(corpo).toMatchObject({ texto: 'Discordo.\nNo meu caso…', paiId: null, meu: true, autor: { nome: 'Ana' } });
    expect(await conversa()).toEqual([{ ...corpo, meu: false }]);
    expect(verificados).toHaveLength(1);
    expect(verificados[0]).toContain('ficha');
  });

  test('só leitor e dono comentam', async () => {
    expect((await comentar(undefined, oi)).status).toBe(401);
    expect(await comentar(await banida(), oi)).toMatchObject({
      status: 403,
      corpo: { erro: 'Sua conta não pode mais comentar nem curtir neste site.' },
    });
    expect(await conversa()).toEqual([]);
    expect((await comentar(await banco.entrar(ana), oi)).status).toBe(201);
    expect((await comentar(await banco.entrar(dono), oi)).status).toBe(201);
  });

  test('HTML volta como o texto que foi escrito', async () => {
    const texto = '<script>alert("oi")</script> & <b>negrito</b>';
    expect((await comentar(await banco.entrar(ana), { texto, robo: 'ficha' })).corpo.texto).toBe(texto);
  });

  test('responde a um comentário ou a uma resposta, mas não a outro artigo nem ao que saiu', async () => {
    const [a, b] = [await banco.entrar(ana), await banco.entrar(bia)];
    const pai = (await comentar(a, oi)).corpo;
    const resposta = await comentar(b, { ...oi, paiId: pai.id });
    expect(resposta).toMatchObject({ status: 201, corpo: { paiId: pai.id } });
    expect(await comentar(a, { ...oi, paiId: resposta.corpo.id })).toMatchObject({ status: 201, corpo: { paiId: resposta.corpo.id } });
    const deOutro = (await comentar(a, oi, '/api/artigos/outro/comentarios')).corpo;
    await banco.excluir(pai.id);
    for (const paiId of [deOutro.id, pai.id, 'x', 7]) {
      expect(await comentar(b, { ...oi, paiId })).toMatchObject({
        status: 400,
        corpo: { erro: 'Não dá mais para responder a este comentário.' },
      });
    }
  });

  test('recusa pedido estragado, texto vazio e texto enorme', async () => {
    const token = await banco.entrar(ana);
    for (const corpo of [undefined, null, [], 'oi', { robo: 'ficha' }, { texto: ' ', robo: 'ficha' }, { texto: 'a'.repeat(5001), robo: 'ficha' }]) {
      expect((await comentar(token, corpo)).status).toBe(400);
    }
    expect((await comentar(token, { texto: 'a'.repeat(200_000), robo: 'ficha' })).status).toBe(400);
    expect(verificados).toEqual([]);
  });

  test('artigo que não existe responde 404', async () => {
    expect((await comentar(await banco.entrar(ana), oi, '/api/artigos/inventado/comentarios')).status).toBe(404);
  });
});

describe('verificação contra robôs', () => {
  const erro = 'Não consegui confirmar que você não é um robô. Tente de novo.';

  test('sem a ficha, com ela recusada ou com o serviço fora do ar, não salva', async () => {
    const token = await banco.entrar(ana);
    expect(await comentar(token, { texto: 'oi' })).toMatchObject({ status: 400, corpo: { erro } });
    expect(verificados).toEqual([]);
    robo = async () => Response.json({ success: false });
    expect(await comentar(token, oi)).toMatchObject({ status: 400, corpo: { erro } });
    robo = () => Promise.reject(new Error('fora do ar'));
    expect(await comentar(token, oi)).toMatchObject({ status: 400, corpo: { erro } });
    expect(await conversa()).toEqual([]);
  });

  test('sem o segredo na Cloudflare, ninguém comenta', async () => {
    ligado = { ...ligado, TURNSTILE_SECRET_KEY: undefined };
    expect((await comentar(await banco.entrar(ana), oi)).status).toBe(400);
  });
});

describe('limite por hora', () => {
  test('o sexto comentário é recusado, e o dono não tem limite', async () => {
    const [a, d] = [await banco.entrar(ana), await banco.entrar(dono)];
    for (let i = 0; i < 5; i++) expect((await comentar(a, oi)).status).toBe(201);
    expect(await comentar(a, oi)).toMatchObject({
      status: 429,
      corpo: { erro: 'Você já enviou 5 comentários nesta hora. Tente de novo mais tarde.' },
    });
    for (let i = 0; i < 6; i++) expect((await comentar(d, oi)).status).toBe(201);
  });
});

describe('excluir', () => {
  test('só o autor e o dono excluem', async () => {
    const [a, b, d, x] = [await banco.entrar(ana), await banco.entrar(bia), await banco.entrar(dono), await banida()];
    const primeiro = `/api/comentarios/${(await comentar(a, oi)).corpo.id}`;
    const segundo = `/api/comentarios/${(await comentar(a, oi)).corpo.id}`;
    expect(await chamar('DELETE', primeiro)).toBe(401);
    expect(await chamar('DELETE', primeiro, b)).toBe(403);
    expect(await chamar('DELETE', primeiro, x)).toBe(403);
    expect(await conversa()).toHaveLength(2);
    expect(await chamar('DELETE', primeiro, a)).toBe(204);
    expect(await chamar('DELETE', segundo, d)).toBe(204);
    expect(await conversa()).toEqual([]);
    expect(await chamar('DELETE', primeiro, a)).toBe(404);
  });
});

describe('denunciar', () => {
  test('avisa o dono uma vez e não esconde o comentário', async () => {
    const [a, b] = [await banco.entrar(ana), await banco.entrar(bia)];
    const { id } = (await comentar(a, oi)).corpo;
    enviados = [];
    const caminho = `/api/comentarios/${id}/denuncia`;
    expect([await chamar('POST', caminho, b), await chamar('POST', caminho, b)]).toEqual([204, 204]);
    expect(await conversa()).toHaveLength(1);
    expect(enviados).toMatchObject([{ subject: 'Denúncia em “Pedido & regras: quem cuida?”' }]);
  });

  test('visitante, banido e o próprio autor não denunciam', async () => {
    const a = await banco.entrar(ana);
    const caminho = `/api/comentarios/${(await comentar(a, oi)).corpo.id}/denuncia`;
    expect(await chamar('POST', caminho)).toBe(401);
    expect(await chamar('POST', caminho, await banida())).toBe(403);
    expect(await chamar('POST', caminho, a)).toBe(403);
    expect(await chamar('POST', caminho, await banco.entrar(dono))).toBe(204);
    expect(await chamar('POST', '/api/comentarios/x/denuncia', a)).toBe(404);
  });

  test('a sexta denúncia na mesma hora é recusada', async () => {
    const [d, b] = [await banco.entrar(dono), await banco.entrar(bia)];
    const respostas: number[] = [];
    for (let i = 0; i < 6; i++) respostas.push(await chamar('POST', `/api/comentarios/${(await comentar(d, oi)).corpo.id}/denuncia`, b));
    expect(respostas).toEqual([204, 204, 204, 204, 204, 429]);
  });
});

describe('aviso por e-mail', () => {
  test('leva o artigo e o link, sem o texto nem o nome de quem comentou', async () => {
    const { corpo } = await comentar(await banco.entrar(ana), { texto: 'meu segredo', robo: 'ficha' });
    expect(enviados).toHaveLength(1);
    expect(enviados[0]).toMatchObject({
      from: { email: 'avisos@vbfm.dev', name: 'vbfm.dev' },
      to: EMAIL_DO_DONO,
      subject: 'Comentário novo em “Pedido & regras: quem cuida?”',
    });
    expect(enviados[0].text).toContain(`https://vbfm.dev/posts/pedido#c-${corpo.id}`);
    expect(JSON.stringify(enviados)).not.toMatch(/meu segredo|Ana/);
  });

  test('o dono não recebe aviso do que ele mesmo escreveu', async () => {
    await comentar(await banco.entrar(dono), oi);
    expect(enviados).toEqual([]);
  });

  test('se o e-mail falhar ou não estiver configurado, o comentário fica salvo', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const token = await banco.entrar(ana);
    ligado = { ...ligado, EMAIL: { send: () => Promise.reject(new Error(`recusado para ${EMAIL_DO_DONO}`)) } };
    expect((await comentar(token, oi)).status).toBe(201);
    ligado = { ...ligado, EMAIL_AVISO: undefined };
    expect((await comentar(token, oi)).status).toBe(201);
    expect(await conversa()).toHaveLength(2);
    expect(JSON.stringify(registro.mock.calls)).not.toContain(EMAIL_DO_DONO);
  });
});

test('o banco não ganha nada quando o pedido é recusado', async () => {
  await comentar(undefined, oi);
  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM envios').first<{ n: number }>();
  expect(total?.n).toBe(0);
});
