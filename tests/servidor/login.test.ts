import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ambiente, banco, pedir } from './ajuda';

const comLogin = ambiente({
  GITHUB_CLIENT_ID: 'cliente-github',
  GITHUB_CLIENT_SECRET: 'segredo-github',
  GOOGLE_CLIENT_ID: 'cliente-google',
  GOOGLE_CLIENT_SECRET: 'segredo-google',
});

type Perfil = { github?: object; google?: object };
let perfil: Perfil;
let chamadas: Request[];

const base64url = (valor: object) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(valor))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

beforeEach(() => {
  chamadas = [];
  perfil = {
    github: { id: 1, login: 'ana-dev', name: 'Ana Lima', avatar_url: 'https://avatars.exemplo/1', email: 'ana@exemplo.com' },
    google: { sub: '2', name: 'Bia Conceição', picture: 'https://fotos.exemplo/2', email: 'bia@exemplo.com' },
  };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada, opcoes) => {
    const pedido = new Request(entrada as RequestInfo, opcoes);
    chamadas.push(pedido.clone() as Request);
    switch (new URL(pedido.url).host + new URL(pedido.url).pathname) {
      case 'github.com/login/oauth/access_token':
        return Response.json({ access_token: 'acesso-github', token_type: 'bearer', scope: '' });
      case 'api.github.com/user':
        return perfil.github ? Response.json(perfil.github) : new Response(null, { status: 500 });
      case 'oauth2.googleapis.com/token':
        return Response.json({ access_token: 'acesso-google', id_token: `e30.${base64url(perfil.google!)}.assinatura` });
      default:
        throw new Error(`Chamada inesperada: ${pedido.url}`);
    }
  });
});
afterEach(() => void vi.restoreAllMocks());

const cookieDe = (resposta: Response, nome: string) =>
  resposta.headers.getSetCookie().find((cookie) => cookie.startsWith(`${nome}=`))?.split(';')[0];

async function sair(provedor: string, volta = '/posts/pedido') {
  const resposta = await pedir('GET', `/api/entrar/${provedor}?volta=${encodeURIComponent(volta)}`, { ambiente: comLogin });
  return { resposta, destino: new URL(resposta.headers.get('Location')!), cookie: cookieDe(resposta, '__Host-entrada')! };
}

async function voltar(provedor: string, consulta: string, cookie?: string) {
  const resposta = await pedir('GET', `/api/voltar/${provedor}?${consulta}`, { ambiente: comLogin, cookie });
  const token = cookieDe(resposta, '__Host-sessao')?.split('=')[1];
  return { resposta, para: resposta.headers.get('Location'), token, conta: token ? await banco.contaPorSessao(token) : null };
}

async function entrar(provedor: string, volta?: string) {
  const { destino, cookie } = await sair(provedor, volta);
  return voltar(provedor, `code=abc&state=${destino.searchParams.get('state')}`, cookie);
}

const contas = async () => (await env.DB.prepare('SELECT * FROM contas').all()).results;

describe('ida ao provedor', () => {
  test('GitHub não pede nenhuma permissão extra', async () => {
    const { resposta, destino } = await sair('github');
    expect(resposta.status).toBe(302);
    expect(destino.origin + destino.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(destino.searchParams.has('scope')).toBe(false);
    expect(destino.searchParams.get('redirect_uri')).toBe('https://vbfm.dev/api/voltar/github');
  });

  test('Google pede só nome e foto, com PKCE', async () => {
    const { destino } = await sair('google');
    expect(destino.host).toBe('accounts.google.com');
    expect(destino.searchParams.get('scope')).toBe('openid profile');
    expect(destino.searchParams.get('code_challenge_method')).toBe('S256');
    expect(destino.searchParams.get('redirect_uri')).toBe('https://vbfm.dev/api/voltar/google');
  });

  test('sem as chaves do provedor, ou com outro nome, responde 404', async () => {
    const soGithub = { ...comLogin, GOOGLE_CLIENT_SECRET: undefined };
    expect((await pedir('GET', '/api/entrar/github', { ambiente: soGithub })).status).toBe(302);
    expect((await pedir('GET', '/api/entrar/google', { ambiente: soGithub })).status).toBe(404);
    expect((await pedir('GET', '/api/voltar/google', { ambiente: soGithub })).status).toBe(404);
    expect((await pedir('GET', '/api/entrar/outro', { ambiente: comLogin })).status).toBe(404);
  });
});

describe('volta do provedor', () => {
  test('entra com o GitHub e volta ao artigo', async () => {
    const { resposta, para, conta } = await entrar('github', '/posts/pedido#comentarios');
    expect([resposta.status, para]).toEqual([302, '/posts/pedido#comentarios']);
    expect(conta).toMatchObject({ nome: 'Ana Lima', foto: 'https://avatars.exemplo/1', papel: 'leitor' });
    expect(cookieDe(resposta, '__Host-entrada')).toBe('__Host-entrada=');
  });

  test('entra com o Google, com acento no nome', async () => {
    const { para, conta } = await entrar('google');
    expect(para).toBe('/posts/pedido');
    expect(conta).toMatchObject({ nome: 'Bia Conceição', foto: 'https://fotos.exemplo/2', papel: 'leitor' });
  });

  test('não guarda e-mail nem token de acesso', async () => {
    await entrar('github');
    await entrar('google');
    const guardado = JSON.stringify(await contas());
    expect(guardado).not.toMatch(/acesso-|@exemplo/);
  });

  test('volta para outro site vira o Início', async () => {
    expect((await entrar('github', 'https://outro.com')).para).toBe('/');
  });

  test('GitHub sem nome usa o nome de usuário', async () => {
    perfil.github = { id: 1, login: 'ana-dev', name: null, avatar_url: null };
    expect((await entrar('github')).conta).toMatchObject({ nome: 'ana-dev', foto: null });
  });

  test('nome enorme é cortado, e foto que não é https é ignorada', async () => {
    perfil.google = { sub: '2', name: `  ${'a'.repeat(300)}`, picture: 'javascript:alert(1)' };
    expect((await entrar('google')).conta).toMatchObject({ nome: 'a'.repeat(80), foto: null });
  });

  test('o dono é o número da conta no GitHub, e não no Google', async () => {
    perfil.github = { id: 100, login: 'x', name: 'Nome Completo do GitHub', avatar_url: null };
    perfil.google = { sub: '100', name: 'Outra pessoa' };
    expect((await entrar('github')).conta).toMatchObject({ papel: 'dono', nome: 'Victor Machado' });
    expect((await entrar('google')).conta).toMatchObject({ papel: 'leitor', nome: 'Outra pessoa' });
  });
});

describe('quando não dá certo, volta para Entrar sem criar conta', () => {
  const falhou = '/entrar?erro=1&volta=%2Fposts%2Fpedido';

  afterEach(async () => expect(await contas()).toEqual([]));

  test('quem veio de uma página em inglês volta para Entrar em inglês', async () => {
    const { cookie } = await sair('github', '/en/posts/order');
    expect(await voltar('github', 'code=abc&state=outro', cookie)).toMatchObject({
      para: '/en/sign-in?erro=1&volta=%2Fen%2Fposts%2Forder',
      token: undefined,
    });
  });

  test('quem veio de uma página em espanhol volta para Entrar em espanhol', async () => {
    const { cookie } = await sair('github', '/es/proyectos/biblioteca');
    expect(await voltar('github', 'code=abc&state=outro', cookie)).toMatchObject({
      para: '/es/entrar?erro=1&volta=%2Fes%2Fproyectos%2Fbiblioteca',
      token: undefined,
    });
  });

  test('state diferente ou de outro provedor', async () => {
    const { destino, cookie } = await sair('github');
    expect(await voltar('github', 'code=abc&state=outro', cookie)).toMatchObject({ para: falhou, token: undefined });
    const state = destino.searchParams.get('state');
    expect(await voltar('google', `code=abc&state=${state}`, cookie)).toMatchObject({ para: falhou, token: undefined });
    expect(chamadas).toHaveLength(0);
  });

  test('sem cookie, ou com ele estragado', async () => {
    for (const cookie of [undefined, '__Host-entrada=lixo', '__Host-entrada=%7B%7D', '__Host-entrada=%']) {
      expect(await voltar('github', 'code=abc&state=undefined', cookie)).toMatchObject({ para: '/entrar?erro=1', token: undefined });
    }
  });

  test('a pessoa desistiu na tela do provedor', async () => {
    const { destino, cookie } = await sair('github');
    const consulta = `error=access_denied&state=${destino.searchParams.get('state')}`;
    expect(await voltar('github', consulta, cookie)).toMatchObject({ para: falhou, token: undefined });
  });

  test('o provedor falhou', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    perfil.github = undefined;
    expect(await entrar('github')).toMatchObject({ para: falhou, token: undefined });
    expect(JSON.stringify(registro.mock.calls)).not.toContain('acesso-');
  });
});
