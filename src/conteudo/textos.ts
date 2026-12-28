import { getCollection, type CollectionEntry } from 'astro:content';
import type { Idioma } from '../idiomas/idioma';
import { rota, type Pasta } from '../idiomas/rotas';
import { conferirSubstituicoes } from './referencias';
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

function emIngles<D extends Datas, E extends Entrada<{ traducaoDe: string; traduzidoEm: Date } & Partial<D>>>(
  pasta: Pasta,
  originais: Entrada<D>[],
  traducoes: E[],
): Publicado<D, E>[] {
  conferirTraducoes(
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
        data: juntar(`en/${pasta}/${entrada.id}.md`, original.data, entrada.data),
        body: entrada.body,
        entrada,
        atrasada: estaAtrasada(original.data.revistoEm, entrada.data.traduzidoEm),
      };
    })
    .sort(doMaisNovo);
}

export type Post = Publicado<CollectionEntry<'posts'>['data'], CollectionEntry<'posts' | 'postsEn'>>;
export type Nota = Publicado<CollectionEntry<'notas'>['data'], CollectionEntry<'notas' | 'notasEn'>>;
export type Projeto = Publicado<CollectionEntry<'projetos'>['data'], CollectionEntry<'projetos' | 'projetosEn'>>;

export async function postsPublicados(idioma: Idioma = 'pt'): Promise<Post[]> {
  const posts = await getCollection('posts');
  conferirSubstituicoes(
    posts.map(({ id, data }) => ({ id, substituidoPor: data.tipo === 'artigo' ? data.substituidoPor : undefined })),
  );
  return idioma === 'pt' ? emPortugues(posts) : emIngles('posts', posts, await getCollection('postsEn'));
}

export async function notasPublicadas(idioma: Idioma = 'pt'): Promise<Nota[]> {
  const notas = await getCollection('notas');
  return idioma === 'pt' ? emPortugues(notas) : emIngles('notas', notas, await getCollection('notasEn'));
}

export async function projetosPublicados(idioma: Idioma = 'pt'): Promise<Projeto[]> {
  const projetos = await getCollection('projetos');
  return idioma === 'pt' ? emPortugues(projetos) : emIngles('projetos', projetos, await getCollection('projetosEn'));
}

const PUBLICADOS = { posts: postsPublicados, notas: notasPublicadas, projetos: projetosPublicados };

/** Endereço da versão de um texto em uma língua, ou null se ela não existir. */
export async function versaoEm(idioma: Idioma, pasta: Pasta, original: string): Promise<string | null> {
  const versao = (await PUBLICADOS[pasta](idioma)).find((texto) => texto.original === original);
  return versao ? rota(idioma, pasta, versao.id) : null;
}

/** Sem nenhuma tradução, o inglês fica escondido do leitor e do Google. */
export async function temIngles(): Promise<boolean> {
  const listas = await Promise.all(Object.values(PUBLICADOS).map((publicados) => publicados('en')));
  return listas.some((textos) => textos.length > 0);
}
