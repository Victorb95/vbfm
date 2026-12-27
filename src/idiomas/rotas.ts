import { idiomaDoCaminho, type Idioma } from './idioma';

const ROTAS = {
  inicio: { pt: '/', en: '/en' },
  artigos: { pt: '/artigos', en: '/en/articles' },
  notas: { pt: '/notas', en: '/en/notes' },
  projetos: { pt: '/projetos', en: '/en/projects' },
  sobre: { pt: '/sobre', en: '/en/about' },
  privacidade: { pt: '/privacidade', en: '/en/privacy' },
  entrar: { pt: '/entrar', en: '/en/sign-in' },
  conta: { pt: '/conta', en: '/en/account' },
  rss: { pt: '/rss.xml', en: '/en/rss.xml' },
} satisfies Record<string, Record<Idioma, string>>;

export type Pagina = keyof typeof ROTAS;
export type Pasta = 'artigos' | 'notas' | 'projetos';

export function rota(idioma: Idioma, pagina: Pagina, id?: string): string {
  const endereco = ROTAS[pagina][idioma];
  return id === undefined ? endereco : `${endereco}/${id}`;
}

/** Para páginas fixas. O que não está na tabela leva ao início da outra língua. */
export function naOutraLingua(caminho: string): string {
  const atual = idiomaDoCaminho(caminho);
  const outra = atual === 'pt' ? 'en' : 'pt';
  const enderecos = Object.values(ROTAS).find((rotas) => rotas[atual] === caminho) ?? ROTAS.inicio;
  return enderecos[outra];
}
