import { getCollection, type CollectionEntry } from 'astro:content';
import { conferirSubstituicoes } from './referencias';

type ComData = { id: string; data: { pensadoEm: Date } };

const doMaisNovo = (a: ComData, b: ComData) =>
  b.data.pensadoEm.getTime() - a.data.pensadoEm.getTime() || a.id.localeCompare(b.id);

export async function artigosPublicados(): Promise<CollectionEntry<'artigos'>[]> {
  const artigos = await getCollection('artigos');
  conferirSubstituicoes(
    artigos.map(({ id, data }) => ({ id, substituidoPor: data.substituidoPor })),
  );
  return artigos.sort(doMaisNovo);
}

export async function notasPublicadas(): Promise<CollectionEntry<'notas'>[]> {
  return (await getCollection('notas')).sort(doMaisNovo);
}

export async function projetosPublicados(): Promise<CollectionEntry<'projetos'>[]> {
  return (await getCollection('projetos')).sort(doMaisNovo);
}
