import { CODIGOS, type Idioma } from '../idiomas/idioma';
import { normalizar } from './normalizar';

export type Assunto = { chave: string; nome: string };

/** Um item por assunto, em ordem alfabética, com a primeira grafia que aparecer. */
export function agruparAssuntos(assuntos: string[], idioma: Idioma = 'pt'): Assunto[] {
  const nomes = new Map<string, string>();
  for (const assunto of assuntos) {
    const chave = normalizar(assunto);
    const nome = assunto.trim();
    if (!nomes.has(chave)) nomes.set(chave, nome.charAt(0).toUpperCase() + nome.slice(1));
  }
  return [...nomes]
    .map(([chave, nome]) => ({ chave, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, CODIGOS[idioma]));
}
