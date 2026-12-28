export const TIPOS = ['artigo', 'pensando-alto'] as const;
export type TipoDePost = (typeof TIPOS)[number];
