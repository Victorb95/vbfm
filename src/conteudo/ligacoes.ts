import type { Idioma } from '../idiomas/idioma';
import { rota, type Pasta } from '../idiomas/rotas';
import { semCodigo } from './arquivos';

export type Destino = { idioma: Idioma; pasta: Pasta; id: string };

const ORIGEM = 'https://vbfm.dev';
const PASTAS: Pasta[] = ['posts', 'notas', 'projetos'];
const LISTAS = (['pt', 'en'] as const).flatMap((idioma) =>
  PASTAS.map((pasta) => ({ idioma, pasta, comeco: `${rota(idioma, pasta)}/` })),
);
// [texto](/posts/x), [texto]: /posts/x e <a href="/posts/x">
const LINK = /(?:\]\(\s*<?|^[ \t]*\[[^\]\n]+\]:\s*<?|\bhref\s*=\s*["']?)([^\s)>"']+)/gm;

/** Os textos deste site que um texto cita com um link. */
export function destinosDe(corpo: string): Destino[] {
  const destinos: Destino[] = [];
  for (const [, link] of semCodigo(corpo).matchAll(LINK)) {
    if (!URL.canParse(link, ORIGEM)) continue;
    const { origin, pathname } = new URL(link, ORIGEM);
    const lista = origin === ORIGEM && LISTAS.find(({ comeco }) => pathname.startsWith(comeco));
    if (!lista) continue;
    const { idioma, pasta, comeco } = lista;
    destinos.push({ idioma, pasta, id: pathname.slice(comeco.length).replace(/\/$/, '') });
  }
  return destinos;
}
