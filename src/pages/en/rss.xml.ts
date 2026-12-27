import type { APIContext } from 'astro';
import { rssEm } from '../../conteudo/rss';

export const GET = (contexto: APIContext) => rssEm('en', contexto);
