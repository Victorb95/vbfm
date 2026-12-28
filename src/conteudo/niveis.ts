import type { Idioma } from '../idiomas/idioma';

/** Quanto o leitor já precisa saber, do menor para o maior. */
export const NIVEIS = ['iniciante', 'intermediario', 'avancado'] as const;

export type Nivel = (typeof NIVEIS)[number];

const NOMES: Record<Idioma, Record<Nivel, string>> = {
  pt: {
    iniciante: 'Nível iniciante',
    intermediario: 'Nível intermediário',
    avancado: 'Nível avançado',
  },
  en: {
    iniciante: 'Beginner level',
    intermediario: 'Intermediate level',
    avancado: 'Advanced level',
  },
  es: {
    iniciante: 'Nivel principiante',
    intermediario: 'Nivel intermedio',
    avancado: 'Nivel avanzado',
  },
};

export const nomeDoNivel = (nivel: Nivel, idioma: Idioma = 'pt'): string => NOMES[idioma][nivel];
