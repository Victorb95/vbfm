export function conferirSubstituicoes(artigos: { id: string; substituidoPor?: string }[]): void {
  const ids = new Set(artigos.map(({ id }) => id));
  for (const { id, substituidoPor } of artigos) {
    if (substituidoPor === undefined) continue;
    if (substituidoPor === id) throw new Error(`artigos/${id}.md aponta para ele mesmo`);
    if (!ids.has(substituidoPor)) {
      throw new Error(`artigos/${id}.md aponta para "${substituidoPor}", que não existe`);
    }
  }
}
