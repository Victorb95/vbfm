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
export const cookieDaSessao = (token: string) => escreverCookie(SESSAO, token, DIAS_DE_SESSAO * 24 * 60 * 60);
export const cookieDeSaida = () => escreverCookie(SESSAO, '', 0);
