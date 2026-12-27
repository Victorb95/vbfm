/** O que a pessoa escreveu e ainda não enviou. Some ao enviar, ao cancelar ou ao fechar a aba. */
const chave = (artigo: string, paiId: string | null) => `rascunho:${artigo}:${paiId ?? ''}`;

export function lerRascunho(artigo: string, paiId: string | null): string {
  try {
    return sessionStorage.getItem(chave(artigo, paiId)) ?? '';
  } catch {
    return '';
  }
}

export function guardarRascunho(artigo: string, paiId: string | null, texto: string) {
  try {
    if (texto) sessionStorage.setItem(chave(artigo, paiId), texto);
    else sessionStorage.removeItem(chave(artigo, paiId));
  } catch {
    // Sem espaço ou sem permissão, o texto continua no campo.
  }
}
