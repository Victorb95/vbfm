import { idiomaDoCaminho, type Idioma } from './idioma';

const ROTAS = {
  inicio: { pt: '/', en: '/en', es: '/es' },
  posts: { pt: '/posts', en: '/en/posts', es: '/es/posts' },
  notas: { pt: '/notas', en: '/en/notes', es: '/es/notas' },
  projetos: { pt: '/projetos', en: '/en/projects', es: '/es/proyectos' },
  sobre: { pt: '/sobre', en: '/en/about', es: '/es/sobre-mi' },
  privacidade: { pt: '/privacidade', en: '/en/privacy', es: '/es/privacidad' },
  entrar: { pt: '/entrar', en: '/en/sign-in', es: '/es/entrar' },
  conta: { pt: '/conta', en: '/en/account', es: '/es/cuenta' },
  rss: { pt: '/rss.xml', en: '/en/rss.xml', es: '/es/rss.xml' },
} satisfies Record<string, Record<Idioma, string>>;

export type Pagina = keyof typeof ROTAS;
export type Pasta = 'posts' | 'notas' | 'projetos';

export function rota(idioma: Idioma, pagina: Pagina, id?: string): string {
  const endereco = ROTAS[pagina][idioma];
  return id === undefined ? endereco : `${endereco}/${id}`;
}

/** Uma página fixa em outra língua, ou null se ela só existir em uma. */
export function paginaEm(idioma: Idioma, caminho: string): string | null {
  const atual = idiomaDoCaminho(caminho);
  return Object.values(ROTAS).find((rotas) => rotas[atual] === caminho)?.[idioma] ?? null;
}
