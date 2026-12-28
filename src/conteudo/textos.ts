import { getCollection, type CollectionEntry } from 'astro:content';
import { chaveDe } from '../comentarios/alvo';
import { IDIOMAS, type Idioma, type LinguaTraduzida } from '../idiomas/idioma';
import { rota, type Pasta } from '../idiomas/rotas';
import { destinosDe } from './ligacoes';
import { conferirSubstituicoes } from './referencias';
import type { TipoDeTexto } from './tipos';
import { conferirTraducoes, estaAtrasada, juntar } from './traducoes';

export type Publicado<D, E> = {
  /** Vira o endereço. */
  id: string;
  /** Nome do arquivo em português. É o que liga as versões, e os comentários também usam este. */
  original: string;
  data: D;
  body?: string;
  /** Vai para o render() do Astro. */
  entrada: E;
  /** O original foi revisto depois desta tradução. */
  atrasada: boolean;
};

type Datas = { pensadoEm: Date; revistoEm?: Date };
type Entrada<D> = { id: string; data: D; body?: string };

const doMaisNovo = (a: Entrada<Datas>, b: Entrada<Datas>) =>
  b.data.pensadoEm.getTime() - a.data.pensadoEm.getTime() || a.id.localeCompare(b.id);

function emPortugues<D extends Datas, E extends Entrada<D>>(entradas: E[]): Publicado<E['data'], E>[] {
  return entradas
    .map((entrada) => ({ id: entrada.id, original: entrada.id, data: entrada.data, body: entrada.body, entrada, atrasada: false }))
    .sort(doMaisNovo);
}

function traduzidos<D extends Datas, E extends Entrada<{ traducaoDe: string; traduzidoEm: Date } & Partial<D>>>(
  idioma: LinguaTraduzida,
  pasta: Pasta,
  originais: Entrada<D>[],
  traducoes: E[],
): Publicado<D, E>[] {
  conferirTraducoes(
    idioma,
    pasta,
    originais.map(({ id }) => id),
    traducoes.map(({ id, data }) => ({ id, traducaoDe: data.traducaoDe })),
  );
  return traducoes
    .map((entrada) => {
      const original = originais.find(({ id }) => id === entrada.data.traducaoDe)!;
      return {
        id: entrada.id,
        original: original.id,
        data: juntar(`${idioma}/${pasta}/${entrada.id}.md`, original.data, entrada.data),
        body: entrada.body,
        entrada,
        atrasada: estaAtrasada(original.data.revistoEm, entrada.data.traduzidoEm),
      };
    })
    .sort(doMaisNovo);
}

export type Post = Publicado<CollectionEntry<'posts'>['data'], CollectionEntry<'posts' | 'postsEn' | 'postsEs'>>;
export type Nota = Publicado<CollectionEntry<'notas'>['data'], CollectionEntry<'notas' | 'notasEn' | 'notasEs'>>;
export type Projeto = Publicado<CollectionEntry<'projetos'>['data'], CollectionEntry<'projetos' | 'projetosEn' | 'projetosEs'>>;

export async function postsPublicados(idioma: Idioma = 'pt'): Promise<Post[]> {
  const posts = await getCollection('posts');
  conferirSubstituicoes(
    posts.map(({ id, data }) => ({ id, substituidoPor: data.tipo === 'artigo' ? data.substituidoPor : undefined })),
  );
  return idioma === 'pt' ? emPortugues(posts) : traduzidos(idioma, 'posts', posts, await getCollection(idioma === 'en' ? 'postsEn' : 'postsEs'));
}

export async function notasPublicadas(idioma: Idioma = 'pt'): Promise<Nota[]> {
  const notas = await getCollection('notas');
  return idioma === 'pt' ? emPortugues(notas) : traduzidos(idioma, 'notas', notas, await getCollection(idioma === 'en' ? 'notasEn' : 'notasEs'));
}

export async function projetosPublicados(idioma: Idioma = 'pt'): Promise<Projeto[]> {
  const projetos = await getCollection('projetos');
  return idioma === 'pt' ? emPortugues(projetos) : traduzidos(idioma, 'projetos', projetos, await getCollection(idioma === 'en' ? 'projetosEn' : 'projetosEs'));
}

const PUBLICADOS = { posts: postsPublicados, notas: notasPublicadas, projetos: projetosPublicados };

/** Endereço da versão de um texto em uma língua, ou null se ela não existir. */
export async function versaoEm(idioma: Idioma, pasta: Pasta, original: string): Promise<string | null> {
  const versao = (await PUBLICADOS[pasta](idioma)).find((texto) => texto.original === original);
  return versao ? rota(idioma, pasta, versao.id) : null;
}

type Ligado = { tipo: TipoDeTexto; titulo: string; endereco: string };

/**
 * Textos que citam este com um link e que ele não cita de volta. Assim, quem escreve o link em um dos lados
 * liga os dois.
 */
export async function textosQueCitam(idioma: Idioma, pasta: Pasta, original: string): Promise<Ligado[]> {
  const pastas = Object.keys(PUBLICADOS) as Pasta[];
  const textos = (
    await Promise.all(pastas.map(async (pasta) => (await PUBLICADOS[pasta](idioma)).map((texto) => ({ pasta, ...texto }))))
  ).flat();
  const citadosPor = async (texto: (typeof textos)[number]) =>
    Promise.all(
      destinosDe(texto.body ?? '').map(async (destino) => {
        const citado = (await PUBLICADOS[destino.pasta](destino.idioma)).find(({ id }) => id === destino.id);
        if (!citado) {
          const link = rota(destino.idioma, destino.pasta, destino.id);
          throw new Error(`${idioma === 'pt' ? '' : `${idioma}/`}${texto.pasta}/${texto.id}.md: o link ${link} não leva a nenhum texto`);
        }
        return chaveDe(destino.pasta, citado.original);
      }),
    );

  const este = chaveDe(pasta, original);
  const daqui = textos.find((texto) => chaveDe(texto.pasta, texto.original) === este);
  const jaCitados = new Set([este, ...(daqui ? await citadosPor(daqui) : [])]);
  const ligados: Ligado[] = [];
  for (const texto of textos) {
    const citados = await citadosPor(texto);
    if (jaCitados.has(chaveDe(texto.pasta, texto.original)) || !citados.includes(este)) continue;
    const { data } = texto;
    const tipo = texto.pasta === 'notas' ? 'nota' : 'tipo' in data ? data.tipo : 'projeto';
    ligados.push({ tipo, titulo: data.titulo, endereco: rota(idioma, texto.pasta, texto.id) });
  }
  return ligados;
}

/** As línguas que têm algum texto. As outras ficam escondidas do leitor e do Google. O português aparece sempre. */
export async function idiomasPublicados(): Promise<Idioma[]> {
  const temTexto = await Promise.all(
    IDIOMAS.map(async (idioma) => {
      const listas = await Promise.all(Object.values(PUBLICADOS).map((publicados) => publicados(idioma)));
      return idioma === 'pt' || listas.some((textos) => textos.length > 0);
    }),
  );
  return IDIOMAS.filter((_, i) => temTexto[i]);
}
