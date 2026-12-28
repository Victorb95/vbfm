import { frasesDosComentarios } from '../idiomas/frases-dos-comentarios';
import type { Idioma } from '../idiomas/idioma';
import type { Acao, Papel } from './tipos';

export const MAXIMO_DE_CARACTERES = 5000;
export const MAXIMO_POR_HORA = 5;

/** De quem é o comentário que a ação atinge. */
export type Alvo = { meu: boolean; doDono: boolean };

export function pode(papel: Papel, acao: Acao, alvo: Alvo = { meu: false, doDono: false }): boolean {
  switch (acao) {
    case 'comentar':
      return papel === 'leitor' || papel === 'dono';
    case 'curtir':
    case 'denunciar':
      return (papel === 'leitor' || papel === 'dono') && !alvo.meu;
    case 'excluir':
      return papel === 'dono' || (papel === 'leitor' && alvo.meu);
    case 'banir':
      return papel === 'dono' && !alvo.doDono;
    case 'verBanidos':
    case 'desbanir':
      return papel === 'dono';
    case 'apagarConta':
      return papel !== 'visitante';
  }
}

export function validarTexto(valor: unknown, idioma: Idioma = 'pt'): { texto: string } | { erro: string } {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  if (!texto) return { erro: frasesDosComentarios(idioma).textoVazio };
  if ([...texto].length > MAXIMO_DE_CARACTERES) return { erro: frasesDosComentarios(idioma).textoLongo };
  return { texto };
}

/** O dono não tem limite, para poder responder a todos. */
export function passouDoLimite(papel: Papel, naUltimaHora: number): boolean {
  return papel !== 'dono' && naUltimaHora >= MAXIMO_POR_HORA;
}

// Os endereços com artigos e articles são antigos e levam aos novos.
const VOLTAS =
  /^\/(conta|banidos|en|en\/account|es|es\/cuenta|((posts|artigos|notas|projetos)|en\/(posts|articles|notes|projects)|es\/(posts|notas|proyectos))\/[a-z0-9-]+(#(comentarios|curtir|c-[a-z0-9-]+))?)?$/;

/** Só aceita páginas deste site, para o login não servir de atalho para outro endereço. */
export function voltaSegura(valor: string | null): string {
  return valor !== null && VOLTAS.test(valor) ? valor : '/';
}
