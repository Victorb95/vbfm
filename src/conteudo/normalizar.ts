/** Tira acentos e maiúsculas, para comparar textos. */
export function normalizar(texto: string): string {
  return texto.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
