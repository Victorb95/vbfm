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

/**
 * Junta ao campo do artigo as respostas guardadas para comentários que não estão mais no ar.
 * Devolve se achou alguma.
 */
export function resgatarRascunhos(artigo: string, noAr: Set<string>): boolean {
  try {
    const comeco = chave(artigo, null);
    const perdidos = Object.keys(sessionStorage).filter(
      (nome) => nome.startsWith(comeco) && nome !== comeco && !noAr.has(nome.slice(comeco.length)),
    );
    const textos = [comeco, ...perdidos].map((nome) => sessionStorage.getItem(nome)).filter(Boolean);
    if (perdidos.length === 0) return false;
    sessionStorage.setItem(comeco, textos.join('\n\n'));
    for (const nome of perdidos) sessionStorage.removeItem(nome);
    return true;
  } catch {
    return false;
  }
}
