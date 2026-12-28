/**
 * Junta os grupos do mais novo para o mais antigo.
 * No mesmo dia, vale a ordem dos grupos e a ordem dentro de cada um.
 */
export const maisNovos = <T extends { data: Date }>(grupos: T[][], limite: number): T[] =>
  grupos
    .flat()
    .sort((a, b) => b.data.getTime() - a.data.getTime())
    .slice(0, limite);
