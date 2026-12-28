import { beforeEach, describe, expect, test } from 'vitest';
import { ambiente, ana, banco, bia, dono, pedir } from './ajuda';

const chamar = async (metodo: string, caminho: string, token?: string) => {
  const resposta = await pedir(metodo, caminho, { token });
  return { status: resposta.status, corpo: (await resposta.json()) as unknown };
};
const conta = async (token: string) => (await banco.contaPorSessao(token))!;

let a: string;
let b: string;
let banida: string;
beforeEach(async () => {
  [a, b, banida] = [await banco.entrar(ana), await banco.entrar(bia), await banco.entrar({ ...ana, externo: '3' })];
  await banco.banir((await conta(banida)).id, { apagar: false });
});

describe('textos', () => {
  const CURTIDA = '/api/artigos/pedido/curtida';
  const CURTIDAS = '/api/artigos/pedido/curtidas';

  test('curte e desfaz, e todos veem o total', async () => {
    expect(await chamar('PUT', CURTIDA, a)).toEqual({ status: 200, corpo: { total: 1, minha: true } });
    expect(await chamar('PUT', CURTIDA, a)).toEqual({ status: 200, corpo: { total: 1, minha: true } });
    expect(await chamar('GET', CURTIDAS)).toEqual({ status: 200, corpo: { conta: null, curtidas: { total: 1, minha: false } } });
    expect(await chamar('GET', CURTIDAS, a)).toMatchObject({ corpo: { conta: { nome: 'Ana' }, curtidas: { total: 1, minha: true } } });
    expect(await chamar('DELETE', CURTIDA, a)).toEqual({ status: 200, corpo: { total: 0, minha: false } });
  });

  test('visitante e banido não curtem', async () => {
    expect((await chamar('PUT', CURTIDA)).status).toBe(401);
    expect(await chamar('PUT', CURTIDA, banida)).toEqual({
      status: 403,
      corpo: { erro: 'Sua conta não pode mais comentar nem curtir neste site.' },
    });
    expect(await banco.curtidasDoTexto('pedido', null)).toEqual({ total: 0, minha: false });
  });

  test('vale para notas e projetos, sem misturar', async () => {
    await chamar('PUT', '/api/artigos/notas.pedido/curtida', a);
    expect(await chamar('GET', '/api/artigos/notas.pedido/curtidas')).toMatchObject({ corpo: { curtidas: { total: 1 } } });
    expect(await chamar('GET', '/api/artigos/projetos.pedido/curtidas')).toMatchObject({ corpo: { curtidas: { total: 0 } } });
  });

  test('texto que não existe responde 404, e outro site não curte', async () => {
    expect((await chamar('PUT', '/api/artigos/inventado/curtida', a)).status).toBe(404);
    expect((await chamar('GET', '/api/artigos/inventado/curtidas')).status).toBe(404);
    expect((await pedir('PUT', CURTIDA, { token: a, origem: 'https://outro.com' })).status).toBe(403);
    expect((await pedir('GET', CURTIDAS, { ambiente: ambiente({ DB: undefined }) })).status).toBe(404);
  });
});

test('no comentário, só os outros curtem', async () => {
  const novo = await banco.comentar({ artigo: 'pedido', contaId: (await conta(a)).id, texto: 'oi', paiId: null });
  const caminho = `/api/comentarios/${novo!.id}/curtida`;
  expect((await chamar('PUT', caminho)).status).toBe(401);
  expect((await chamar('PUT', caminho, a)).status).toBe(403);
  expect((await chamar('PUT', caminho, banida)).status).toBe(403);
  expect(await chamar('PUT', caminho, b)).toEqual({ status: 200, corpo: { total: 1, minha: true } });
  expect(await chamar('PUT', caminho, await banco.entrar(dono))).toEqual({ status: 200, corpo: { total: 2, minha: true } });
  expect(await chamar('DELETE', caminho, b)).toEqual({ status: 200, corpo: { total: 1, minha: false } });
  await banco.excluir(novo!.id);
  expect((await chamar('PUT', caminho, b)).status).toBe(404);
});
