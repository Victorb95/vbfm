import { normalizar } from './normalizar';

/** Os assuntos são as chaves de agruparAssuntos. */
export type ItemDaLista = { url: string; assuntos: string[] };

export function urlsVisiveis(
  itens: ItemDaLista[],
  { assunto, encontradas }: { assunto?: string; encontradas?: string[] },
): string[] {
  return itens
    .filter((item) => assunto === undefined || item.assuntos.includes(assunto))
    .filter((item) => encontradas === undefined || encontradas.includes(item.url))
    .map(({ url }) => url);
}

const palavras = (texto: string) => normalizar(texto).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

function letrasIguais(a: string, b: string): number {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

/**
 * Confere se o texto tem mesmo todas as palavras buscadas.
 * O Pagefind também aceita palavras que são só o começo do termo: "docker" traria todo texto com "do".
 * O fim pode variar em até 3 letras, para "pedidos" achar "pedido".
 */
export function combina(termo: string, texto: string): boolean {
  const doTexto = palavras(texto);
  return palavras(termo).every((buscada) => {
    const minimo = Math.min(buscada.length, Math.max(3, buscada.length - 3));
    return doTexto.some((palavra) => letrasIguais(buscada, palavra) >= minimo);
  });
}
