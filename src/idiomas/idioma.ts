/** O português vem primeiro, porque é a língua dos originais. */
export const IDIOMAS = ['pt', 'en', 'es'] as const;

export type Idioma = (typeof IDIOMAS)[number];

/** As línguas para as quais os textos são traduzidos. */
export type LinguaTraduzida = Exclude<Idioma, 'pt'>;

/** Como cada língua é declarada ao navegador e ao Google. */
export const CODIGOS: Record<Idioma, string> = { pt: 'pt-BR', en: 'en', es: 'es' };

/** Cada tradução fica em uma pasta com o código da língua, dentro da pasta de textos. */
export function idiomaDoArquivo(arquivo: URL | undefined): Idioma {
  return (arquivo?.pathname.match(/\/(en|es)\/(posts|notas|projetos)\/[^/]+$/)?.[1] ?? 'pt') as Idioma;
}

/** No build, o caminho ainda termina em .html. */
export function idiomaDoCaminho(caminho: string): Idioma {
  return (caminho.match(/^\/(en|es)(\/|\.html$|$)/)?.[1] ?? 'pt') as Idioma;
}
