export function conferirSubstituicoes(posts: { id: string; substituidoPor?: string }[]): void {
  const ids = new Set(posts.map(({ id }) => id));
  for (const { id, substituidoPor } of posts) {
    if (substituidoPor === undefined) continue;
    if (substituidoPor === id) throw new Error(`posts/${id}.md aponta para ele mesmo`);
    if (!ids.has(substituidoPor)) {
      throw new Error(`posts/${id}.md aponta para "${substituidoPor}", que não existe`);
    }
  }
}
