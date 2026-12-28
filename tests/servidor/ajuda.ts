import { env } from 'cloudflare:workers';
import { atender, type Ambiente } from '../../src/servidor/rotas';
import { criarBanco } from '../../src/servidor/banco';
import { site } from '../../src/site';

export const ORIGEM = 'https://vbfm.dev';

export const banco = criarBanco(env.DB, { dono: { github: '100', nome: site.autor } });

export const ana = { provedor: 'github', externo: '1', nome: 'Ana', foto: null } as const;
export const bia = { provedor: 'google', externo: '2', nome: 'Bia', foto: null } as const;
export const dono = { provedor: 'github', externo: '100', nome: 'Nome do GitHub', foto: null } as const;

const paginas: Record<string, string> = {
  '/titulos.json': JSON.stringify({
    pedido: 'Pedido & regras: quem cuida?',
    outro: 'Outro',
    'notas.pedido': 'Uma nota',
    'projetos.pedido': 'Um projeto',
  }),
  '/posts/pedido': 'o artigo',
};

export function ambiente(mudancas: Partial<Ambiente> = {}): Ambiente {
  return {
    DB: env.DB,
    DONO_GITHUB: '100',
    ASSETS: {
      async fetch(pedido: Request | URL | string) {
        const { pathname } = new URL(pedido instanceof Request ? pedido.url : pedido);
        const corpo = paginas[pathname];
        return new Response(corpo ?? 'não achei', { status: corpo ? 200 : 404 });
      },
    },
    ...mudancas,
  };
}

type Opcoes = { token?: string; corpo?: unknown; origem?: string | null; cookie?: string; ambiente?: Ambiente; idioma?: string };

/** Chama uma rota como o navegador faria e espera o que ficou para depois da resposta. */
export async function pedir(metodo: string, caminho: string, opcoes: Opcoes = {}): Promise<Response> {
  const cabecalhos = new Headers();
  const cookies = [opcoes.cookie, opcoes.token && `__Host-sessao=${opcoes.token}`].filter(Boolean);
  if (cookies.length) cabecalhos.set('Cookie', cookies.join('; '));
  const origem = opcoes.origem === undefined && metodo !== 'GET' ? ORIGEM : opcoes.origem;
  if (opcoes.idioma) cabecalhos.set('Accept-Language', opcoes.idioma);
  if (origem) cabecalhos.set('Origin', origem);
  const depois: Promise<unknown>[] = [];
  const resposta = await atender(
    new Request(ORIGEM + caminho, {
      method: metodo,
      headers: cabecalhos,
      redirect: 'manual',
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
    }),
    opcoes.ambiente ?? ambiente(),
    { waitUntil: (promessa) => void depois.push(promessa) },
  );
  await Promise.all(depois);
  return resposta;
}
