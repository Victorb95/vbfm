import type { Idioma } from '../idiomas/idioma';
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

// Terminações que mudam no plural, já sem acento: função/funções, nível/níveis, imagem/imagens.
type Trocas = [string, string[]][];
const EM_PORTUGUES: Trocas = [
  ['ao', ['oes', 'aos', 'aes']],
  ['oes', ['ao']],
  ['aes', ['ao']],
  ['al', ['ais']],
  ['ais', ['al']],
  ['el', ['eis']],
  ['il', ['is', 'eis']],
  ['eis', ['el', 'il']],
  ['ol', ['ois']],
  ['ois', ['ol']],
  ['ul', ['uis']],
  ['uis', ['ul']],
  ['m', ['ns']],
  ['ns', ['m']],
  ['r', ['res']],
  ['res', ['r']],
  ['z', ['zes']],
  ['zes', ['z']],
];

const EM_INGLES: Trocas = [
  ['y', ['ies']],
  ['ies', ['y']],
  ['es', ['']],
  ['s', ['ses']],
  ['x', ['xes']],
  ['ch', ['ches']],
  ['sh', ['shes']],
];

// Depois de consoante, o plural ganha es, e o z vira c: error/errores, función/funciones, vez/veces.
const EM_ESPANHOL: Trocas = [
  ...['d', 'j', 'l', 'n', 'r', 's', 'y'].flatMap((fim): Trocas => [
    [fim, [`${fim}es`]],
    [`${fim}es`, [fim]],
  ]),
  ['z', ['ces']],
  ['ces', ['z']],
];

const TROCAS: Record<Idioma, Trocas> = { pt: EM_PORTUGUES, en: EM_INGLES, es: EM_ESPANHOL };

/** A palavra e as formas prováveis no singular e no plural. O Pagefind não liga umas às outras. */
export function variantes(palavra: string, idioma: Idioma = 'pt'): string[] {
  const base = normalizar(palavra);
  const formas = [palavra, base, base.endsWith('s') ? base.slice(0, -1) : `${base}s`];
  for (const [fim, outros] of TROCAS[idioma]) {
    if (base.endsWith(fim)) formas.push(...outros.map((outro) => base.slice(0, -fim.length) + outro));
  }
  return [...new Set(formas)].filter((forma) => forma.length > 1 || forma === palavra);
}
