import { rota, type Pasta } from '../idiomas/rotas';

/**
 * Nome que liga um texto aos seus comentários no banco. O do post é só o nome do arquivo, porque
 * os primeiros comentários foram gravados assim. O ponto não pode aparecer em nome de arquivo.
 */
export const chaveDe = (pasta: Pasta, original: string): string => (pasta === 'posts' ? original : `${pasta}.${original}`);

/** Endereço em português do texto dono da chave. */
export function enderecoDaChave(chave: string): string {
  const [, pasta = 'posts', original] = chave.match(/^(?:(notas|projetos)\.)?(.*)$/)!;
  return rota('pt', pasta as Pasta, original);
}
