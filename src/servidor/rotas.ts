import type { D1Database } from '@cloudflare/workers-types';
import { pode } from '../comentarios/regras';
import type { Acao, Conta } from '../comentarios/tipos';
import { site } from '../site';
import { criarBanco, type Banco } from './banco';
import { banir, desbanir, listarBanidos } from './banidos';
import { comentar, denunciar, excluir, listar } from './comentarios';
import { curtirComentario, curtirTexto, listarCurtidas } from './curtidas';
import { irParaProvedor, voltarDoProvedor } from './login';
import { erro, json, naoEncontrei, semLogin, semPermissao, vazio } from './respostas';
import { cookiesDeSaida, tokenDaSessao } from './sessao';

export type Ambiente = {
  ASSETS: { fetch(pedido: Request | URL | string): Promise<Response> };
  /** Só existe no endereço oficial. Sem ele, a API fica desligada. */
  DB?: D1Database;
  DONO_GITHUB: string;
  // Segredos, gravados na Cloudflare. Sem o par de um provedor, o login com ele fica desligado.
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Verificação contra robôs. Sem ela, ninguém comenta. */
  TURNSTILE_SECRET_KEY?: string;
  /** Para onde vão os avisos. É segredo porque o repositório é público. */
  EMAIL_AVISO?: string;
  EMAIL?: { send(mensagem: { from: { email: string; name: string }; to: string; subject: string; text: string }): Promise<unknown> };
};

export type Contexto = {
  pedido: Request;
  url: URL;
  ambiente: Ambiente;
  banco: Banco;
  conta: Conta | null;
  parametros: Record<string, string | undefined>;
  /** Trabalho que continua depois de a resposta sair. */
  depois(promessa: Promise<unknown>): void;
};

type Rota = [metodo: string, caminho: string, atender: (contexto: Contexto) => Promise<Response>];

const rotas: Rota[] = [
  ['GET', '/api/entrar/:provedor', irParaProvedor],
  ['GET', '/api/voltar/:provedor', voltarDoProvedor],
  ['GET', '/api/eu', async ({ conta }) => json({ conta })],
  [
    'DELETE',
    '/api/eu',
    comPermissao('apagarConta', async ({ banco, conta }) => {
      await banco.apagarConta(conta.id);
      return vazio(cookiesDeSaida());
    }),
  ],
  [
    'POST',
    '/api/sair',
    async ({ banco, pedido }) => {
      const token = tokenDaSessao(pedido);
      if (token) await banco.sair(token);
      return vazio(cookiesDeSaida());
    },
  ],
  ['GET', '/api/artigos/:artigo/comentarios', listar],
  ['POST', '/api/artigos/:artigo/comentarios', comentar],
  ['GET', '/api/artigos/:artigo/curtidas', listarCurtidas],
  ['PUT', '/api/artigos/:artigo/curtida', curtirTexto],
  ['DELETE', '/api/artigos/:artigo/curtida', curtirTexto],
  ['DELETE', '/api/comentarios/:id', excluir],
  ['PUT', '/api/comentarios/:id/curtida', curtirComentario],
  ['DELETE', '/api/comentarios/:id/curtida', curtirComentario],
  ['POST', '/api/comentarios/:id/denuncia', denunciar],
  ['POST', '/api/comentarios/:id/banir', banir],
  ['GET', '/api/banidos', comPermissao('verBanidos', listarBanidos)],
  ['DELETE', '/api/banidos/:id', comPermissao('desbanir', desbanir)],
];

const padroes = rotas.map(([metodo, pathname, atender]) => ({ metodo, padrao: new URLPattern({ pathname }), atender }));

export async function atender(
  pedido: Request,
  ambiente: Ambiente,
  execucao: { waitUntil(promessa: Promise<unknown>): void },
): Promise<Response> {
  const url = new URL(pedido.url);
  if (url.pathname !== '/api' && !url.pathname.startsWith('/api/')) return ambiente.ASSETS.fetch(pedido);
  let resposta: Response;
  try {
    resposta = await atenderApi(pedido, url, ambiente, execucao);
  } catch (motivo) {
    console.error('Falha em', pedido.method, url.pathname, motivo);
    resposta = erro(500, 'Algo deu errado aqui. Tente de novo.');
  }
  resposta.headers.set('Cache-Control', 'no-store');
  return resposta;
}

async function atenderApi(
  pedido: Request,
  url: URL,
  ambiente: Ambiente,
  execucao: { waitUntil(promessa: Promise<unknown>): void },
): Promise<Response> {
  if (!ambiente.DB) return naoEncontrei();
  const rota = padroes.find(({ metodo, padrao }) => metodo === pedido.method && padrao.test(url));
  if (!rota) return naoEncontrei();
  if (pedido.method !== 'GET' && pedido.headers.get('Origin') !== url.origin) return semPermissao();

  const banco = criarBanco(ambiente.DB, { dono: { github: ambiente.DONO_GITHUB, nome: site.autor } });
  const token = tokenDaSessao(pedido);
  return rota.atender({
    pedido,
    url,
    ambiente,
    banco,
    conta: token ? await banco.contaPorSessao(token) : null,
    parametros: rota.padrao.exec(url)!.pathname.groups,
    depois: (promessa) => execucao.waitUntil(promessa),
  });
}

type ComConta = Contexto & { conta: Conta };

function comPermissao(acao: Acao, atender: (contexto: ComConta) => Promise<Response>): Rota[2] {
  return async (contexto) => {
    const { conta } = contexto;
    if (!conta) return semLogin();
    if (!pode(conta.papel, acao)) return semPermissao();
    return atender({ ...contexto, conta });
  };
}
