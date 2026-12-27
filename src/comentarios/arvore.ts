import type { Comentario } from './tipos';

export type NaLista = {
  comentario: Comentario;
  /** Zero para quem comentou o artigo, um para quem respondeu, e assim por diante. */
  nivel: number;
  /** Nome de quem recebeu a resposta. Nulo se não é resposta ou se o comentário saiu. */
  respondeA: string | null;
};

/** Recebe os comentários do mais antigo ao mais novo e põe cada resposta abaixo de quem ela responde. */
export function emOrdem(comentarios: Comentario[]): NaLista[] {
  const filhos = Map.groupBy(comentarios, ({ paiId }) => paiId);
  const ordenados: NaLista[] = [];
  // Uma pilha, e não uma função que chama a si mesma, porque não há limite de níveis.
  const pilha: NaLista[] = [];
  const empilhar = (pai: Comentario | null, nivel: number) => {
    for (const comentario of (filhos.get(pai?.id ?? null) ?? []).toReversed()) {
      pilha.push({ comentario, nivel, respondeA: pai?.autor?.nome ?? null });
    }
  };
  empilhar(null, 0);
  for (let atual = pilha.pop(); atual; atual = pilha.pop()) {
    ordenados.push(atual);
    empilhar(atual.comentario, atual.nivel + 1);
  }
  return ordenados;
}
