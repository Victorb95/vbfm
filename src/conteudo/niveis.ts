/** Quanto o leitor já precisa saber, do menor para o maior. */
export const NIVEIS = ['iniciante', 'intermediario', 'avancado'] as const;

export type Nivel = (typeof NIVEIS)[number];

const NOMES: Record<Nivel, string> = {
  iniciante: 'Nível iniciante',
  intermediario: 'Nível intermediário',
  avancado: 'Nível avançado',
};

export const nomeDoNivel = (nivel: Nivel): string => NOMES[nivel];
