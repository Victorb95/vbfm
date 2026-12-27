import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { CODIGOS, type Idioma } from '../idiomas/idioma';
import { rota } from '../idiomas/rotas';
import { site } from '../site';
import { artigosPublicados, notasPublicadas } from './textos';

export async function rssEm(idioma: Idioma, contexto: APIContext): Promise<Response> {
  const artigos = (await artigosPublicados(idioma)).map(({ id, data }) => ({ data, link: rota(idioma, 'artigos', id) }));
  const notas = (await notasPublicadas(idioma)).map(({ id, data }) => ({ data, link: rota(idioma, 'notas', id) }));

  return rss({
    title: site.autor,
    description: site.descricao[idioma],
    site: contexto.site!,
    trailingSlash: false,
    customData: `<language>${CODIGOS[idioma]}</language>`,
    items: [...artigos, ...notas]
      .sort((a, b) => b.data.pensadoEm.getTime() - a.data.pensadoEm.getTime())
      .map(({ data, link }) => ({
        title: data.titulo,
        description: data.resumo,
        pubDate: data.pensadoEm,
        link,
      })),
  });
}
