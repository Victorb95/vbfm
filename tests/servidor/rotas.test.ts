import { afterEach, describe, expect, test, vi } from 'vitest';
import { cookiesDaSessao, cookiesDeSaida } from '../../src/servidor/sessao';
import { ambiente, ana, banco, bia, dono, pedir } from './ajuda';

afterEach(() => void vi.restoreAllMocks());

const LISTA = '/api/artigos/pedido/comentarios';

test('fora de /api, entrega a página pronta', async () => {
  expect(await (await pedir('GET', '/posts/pedido')).text()).toBe('o artigo');
  expect((await pedir('GET', '/nada')).status).toBe(404);
});

test('sem banco, como nos endereços de teste, só a API fica desligada', async () => {
  const semBanco = ambiente({ DB: undefined });
  expect((await pedir('GET', LISTA, { ambiente: semBanco })).status).toBe(404);
  expect((await pedir('GET', '/posts/pedido', { ambiente: semBanco })).status).toBe(200);
});

test('rota que não existe responde 404 em JSON', async () => {
  for (const caminho of ['/api', '/api/', '/api/nada', '/api/artigos/pedido']) {
    const resposta = await pedir('GET', caminho);
    expect([resposta.status, await resposta.json()]).toEqual([404, { erro: 'Não encontrei.' }]);
  }
});

describe('ler os comentários', () => {
  test('qualquer pessoa lê, e o e-mail e o número da conta não saem', async () => {
    const autora = await banco.contaPorSessao(await banco.entrar(ana));
    await banco.comentar({ artigo: 'pedido', contaId: autora!.id, texto: 'oi', paiId: null });
    const resposta = await pedir('GET', LISTA);
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({
      conta: null,
      comentarios: [
        {
          id: expect.any(String),
          paiId: null,
          texto: 'oi',
          criadoEm: expect.any(String),
          autor: { nome: 'Ana', foto: null, dono: false },
          meu: false,
          curtidas: { total: 0, minha: false },
        },
      ],
    });
  });

  test('artigo que não existe responde 404', async () => {
    expect((await pedir('GET', '/api/artigos/inventado/comentarios')).status).toBe(404);
    expect((await pedir('GET', '/api/artigos/constructor/comentarios')).status).toBe(404);
  });

  test('post, nota e projeto com o mesmo nome têm conversas separadas', async () => {
    const autora = await banco.contaPorSessao(await banco.entrar(ana));
    for (const artigo of ['pedido', 'notas.pedido', 'projetos.pedido']) {
      await banco.comentar({ artigo, contaId: autora!.id, texto: `em ${artigo}`, paiId: null });
    }
    for (const artigo of ['pedido', 'notas.pedido', 'projetos.pedido']) {
      const resposta = await pedir('GET', `/api/artigos/${artigo}/comentarios`);
      const { comentarios } = (await resposta.json()) as { comentarios: { texto: string }[] };
      expect(comentarios.map(({ texto }) => texto)).toEqual([`em ${artigo}`]);
    }
  });

  test('nada da API fica em cache', async () => {
    for (const caminho of [LISTA, '/api/eu', '/api/nada']) {
      expect((await pedir('GET', caminho)).headers.get('Cache-Control')).toBe('no-store');
    }
  });
});

describe('conta', () => {
  test('diz quem entrou', async () => {
    expect(await (await pedir('GET', '/api/eu')).json()).toEqual({ conta: null });
    expect(await (await pedir('GET', '/api/eu', { token: 'inventado' })).json()).toEqual({ conta: null });
    const token = await banco.entrar(dono);
    expect(await (await pedir('GET', '/api/eu', { token })).json()).toMatchObject({
      conta: { nome: 'Victor Machado', papel: 'dono' },
    });
  });

  test('sair encerra a sessão e limpa o cookie', async () => {
    const token = await banco.entrar(ana);
    const resposta = await pedir('POST', '/api/sair', { token });
    expect([resposta.status, resposta.headers.getSetCookie()]).toEqual([204, cookiesDeSaida()]);
    expect(await banco.contaPorSessao(token)).toBeNull();
  });

  test('apagar a conta precisa de login e apaga também a de quem foi banido', async () => {
    expect((await pedir('DELETE', '/api/eu')).status).toBe(401);
    const token = await banco.entrar(bia);
    await banco.banir((await banco.contaPorSessao(token))!.id, { apagar: false });
    const resposta = await pedir('DELETE', '/api/eu', { token });
    expect([resposta.status, resposta.headers.getSetCookie()]).toEqual([204, cookiesDeSaida()]);
    expect(await banco.contaPorSessao(token)).toBeNull();
  });
});

test('o cookie só vai para este site, por conexão segura, e o JavaScript não lê', () => {
  expect(cookiesDaSessao('abc')).toEqual([
    '__Host-sessao=abc; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax',
    // Sem HttpOnly, para a página ler. Não identifica ninguém.
    'entrou=1; Path=/; Max-Age=2592000; Secure; SameSite=Lax',
  ]);
  expect(cookiesDeSaida()).toEqual(['__Host-sessao=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax', 'entrou=; Path=/; Max-Age=0; Secure; SameSite=Lax']);
});

test('pedido que muda algo e vem de outro site é recusado', async () => {
  const token = await banco.entrar(ana);
  for (const origem of [null, 'null', 'https://outro.com', 'https://staging.vbfm.dev']) {
    expect((await pedir('DELETE', '/api/eu', { token, origem })).status).toBe(403);
    expect((await pedir('POST', '/api/sair', { token, origem })).status).toBe(403);
  }
  expect(await banco.contaPorSessao(token)).not.toBeNull();
});

test('erro inesperado responde 500 sem contar o motivo', async () => {
  const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
  const quebrado = ambiente({ ASSETS: { fetch: () => Promise.reject(new Error('detalhe interno')) } });
  const resposta = await pedir('GET', LISTA, { ambiente: quebrado });
  expect([resposta.status, await resposta.json()]).toEqual([500, { erro: 'Algo deu errado aqui. Tente de novo.' }]);
  expect(registro).toHaveBeenCalledOnce();
});
