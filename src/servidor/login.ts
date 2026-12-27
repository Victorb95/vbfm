import { decodeIdToken, generateCodeVerifier, generateState, GitHub, Google } from 'arctic';
import { voltaSegura } from '../comentarios/regras';
import type { Provedor } from '../comentarios/tipos';
import { idiomaDoCaminho } from '../idiomas/idioma';
import { rota } from '../idiomas/rotas';
import { naoEncontrei } from './respostas';
import type { Ambiente, Contexto } from './rotas';
import { cookiesDaSessao, escreverCookie, lerCookie } from './sessao';

const ENTRADA = '__Host-entrada';
const DEZ_MINUTOS = 600;
const MAXIMO_DO_NOME = 80;

type Perfil = { externo: string; nome: string; foto: string | null };

type Login = {
  ida(state: string, verificador: string): URL;
  /** Troca o código pelo perfil. O token de acesso é usado aqui e descartado. */
  perfil(codigo: string, verificador: string): Promise<Perfil>;
};

/** O que o navegador guarda enquanto a pessoa está na tela do provedor. */
type Entrada = { provedor: string; state: string; verificador: string; volta: string };

function criarLogin(provedor: string, ambiente: Ambiente, origem: string): Login | null {
  const retorno = `${origem}/api/voltar/${provedor}`;

  if (provedor === 'github' && ambiente.GITHUB_CLIENT_ID && ambiente.GITHUB_CLIENT_SECRET) {
    const github = new GitHub(ambiente.GITHUB_CLIENT_ID, ambiente.GITHUB_CLIENT_SECRET, retorno);
    return {
      ida: (state) => github.createAuthorizationURL(state, []),
      async perfil(codigo) {
        const tokens = await github.validateAuthorizationCode(codigo);
        const resposta = await fetch('https://api.github.com/user', {
          headers: { Authorization: `Bearer ${tokens.accessToken()}`, 'User-Agent': 'vbfm.dev' },
        });
        if (!resposta.ok) throw new Error(`GitHub respondeu ${resposta.status}`);
        const { id, login, name, avatar_url } = (await resposta.json()) as Record<string, unknown>;
        return montarPerfil(id, name || login, avatar_url);
      },
    };
  }

  if (provedor === 'google' && ambiente.GOOGLE_CLIENT_ID && ambiente.GOOGLE_CLIENT_SECRET) {
    const google = new Google(ambiente.GOOGLE_CLIENT_ID, ambiente.GOOGLE_CLIENT_SECRET, retorno);
    return {
      ida: (state, verificador) => google.createAuthorizationURL(state, verificador, ['openid', 'profile']),
      async perfil(codigo, verificador) {
        const tokens = await google.validateAuthorizationCode(codigo, verificador);
        // Veio direto do Google por HTTPS, então não é preciso conferir a assinatura.
        const { sub, name, picture } = decodeIdToken(tokens.idToken()) as Record<string, unknown>;
        return montarPerfil(sub, name, picture);
      },
    };
  }

  return null;
}

function montarPerfil(externo: unknown, nome: unknown, foto: unknown): Perfil {
  if (typeof externo !== 'string' && typeof externo !== 'number') throw new Error('Perfil sem número da conta');
  const limpo = typeof nome === 'string' ? [...nome.trim()].slice(0, MAXIMO_DO_NOME).join('') : '';
  return {
    externo: String(externo),
    nome: limpo || 'Leitor',
    foto: typeof foto === 'string' && foto.startsWith('https://') ? foto : null,
  };
}

export async function irParaProvedor({ ambiente, parametros, url }: Contexto): Promise<Response> {
  const provedor = parametros.provedor!;
  const login = criarLogin(provedor, ambiente, url.origin);
  if (!login) return naoEncontrei();
  const entrada: Entrada = {
    provedor,
    state: generateState(),
    verificador: generateCodeVerifier(),
    volta: voltaSegura(url.searchParams.get('volta')),
  };
  return redirecionar(login.ida(entrada.state, entrada.verificador).href, [
    escreverCookie(ENTRADA, encodeURIComponent(JSON.stringify(entrada)), DEZ_MINUTOS),
  ]);
}

export async function voltarDoProvedor({ ambiente, banco, parametros, pedido, url }: Contexto): Promise<Response> {
  const provedor = parametros.provedor!;
  const login = criarLogin(provedor, ambiente, url.origin);
  if (!login) return naoEncontrei();

  const entrada = lerEntrada(pedido);
  const limpar = escreverCookie(ENTRADA, '', 0);
  const falhou = () => {
    const entrar = rota(idiomaDoCaminho(entrada?.volta ?? '/'), 'entrar');
    return redirecionar(`${entrar}?erro=1${entrada ? `&volta=${encodeURIComponent(entrada.volta)}` : ''}`, [limpar]);
  };

  const codigo = url.searchParams.get('code');
  if (!codigo || !entrada || entrada.provedor !== provedor || entrada.state !== url.searchParams.get('state')) return falhou();

  let perfil: Perfil;
  try {
    perfil = await login.perfil(codigo, entrada.verificador);
  } catch (motivo) {
    console.error('Falha no login com', provedor, motivo instanceof Error ? motivo.message : 'erro desconhecido');
    return falhou();
  }
  const token = await banco.entrar({ provedor: provedor as Provedor, ...perfil });
  return redirecionar(entrada.volta, [limpar, ...cookiesDaSessao(token)]);
}

function lerEntrada(pedido: Request): Entrada | null {
  try {
    const entrada = JSON.parse(decodeURIComponent(lerCookie(pedido, ENTRADA) ?? 'null')) as Partial<Entrada> | null;
    if (!entrada?.provedor || !entrada.state || !entrada.verificador) return null;
    return { ...(entrada as Entrada), volta: voltaSegura(entrada.volta ?? null) };
  } catch {
    return null;
  }
}

function redirecionar(para: string, cookies: string[]): Response {
  const resposta = new Response(null, { status: 302, headers: { Location: para } });
  for (const cookie of cookies) resposta.headers.append('Set-Cookie', cookie);
  return resposta;
}
