export type Idioma = 'pt' | 'en';

/** Como cada língua é declarada ao navegador e ao Google. */
export const CODIGOS: Record<Idioma, string> = { pt: 'pt-BR', en: 'en' };

/** Os textos em inglês ficam em uma pasta en, dentro da pasta de textos. */
export function idiomaDoArquivo(arquivo: URL | undefined): Idioma {
  return /\/en\/(artigos|notas|projetos)\/[^/]+$/.test(arquivo?.pathname ?? '') ? 'en' : 'pt';
}

/** No build, o caminho ainda termina em .html. */
export function idiomaDoCaminho(caminho: string): Idioma {
  return /^\/en(\/|\.html$|$)/.test(caminho) ? 'en' : 'pt';
}
