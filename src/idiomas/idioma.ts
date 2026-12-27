export type Idioma = 'pt' | 'en';

/** Como cada língua é declarada ao navegador e ao Google. */
export const CODIGOS: Record<Idioma, string> = { pt: 'pt-BR', en: 'en' };

/** No build, o caminho ainda termina em .html. */
export function idiomaDoCaminho(caminho: string): Idioma {
  return /^\/en(\/|\.html$|$)/.test(caminho) ? 'en' : 'pt';
}
