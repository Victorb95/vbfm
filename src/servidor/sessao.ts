import { DIAS_DE_SESSAO } from './banco';

const SESSAO = '__Host-sessao';

export function lerCookie(pedido: Request, nome: string): string | null {
  const partes = (pedido.headers.get('Cookie') ?? '').split(/; */);
  return partes.find((parte) => parte.startsWith(`${nome}=`))?.slice(nome.length + 1) || null;
}

/** O prefixo __Host- faz o navegador recusar o cookie se ele vier de um subdomínio. */
export function escreverCookie(nome: string, valor: string, segundos: number): string {
  return `${nome}=${valor}; Path=/; Max-Age=${segundos}; HttpOnly; Secure; SameSite=Lax`;
}

export const tokenDaSessao = (pedido: Request) => lerCookie(pedido, SESSAO);

/** Vai junto uma marca que a página consegue ler. Ela só diz que alguém entrou, para o topo não consultar o servidor à toa. */
const cookies = (token: string, marca: string, segundos: number) => [
  escreverCookie(SESSAO, token, segundos),
  `entrou=${marca}; Path=/; Max-Age=${segundos}; Secure; SameSite=Lax`,
];
export const cookiesDaSessao = (token: string) => cookies(token, '1', DIAS_DE_SESSAO * 24 * 60 * 60);
export const cookiesDeSaida = () => cookies('', '', 0);
