import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { artigosPublicados, notasPublicadas } from '../conteudo/textos';
import { site } from '../site';

export async function GET(contexto: APIContext) {
  const artigos = (await artigosPublicados()).map((texto) => ({ ...texto, pasta: 'artigos' }));
  const notas = (await notasPublicadas()).map((texto) => ({ ...texto, pasta: 'notas' }));

  return rss({
    title: site.autor,
    description: site.descricao,
    site: contexto.site!,
    trailingSlash: false,
    customData: '<language>pt-BR</language>',
    items: [...artigos, ...notas]
      .sort((a, b) => b.data.pensadoEm.getTime() - a.data.pensadoEm.getTime())
      .map(({ id, pasta, data }) => ({
        title: data.titulo,
        description: data.resumo,
        pubDate: data.pensadoEm,
        link: `/${pasta}/${id}`,
      })),
  });
}
