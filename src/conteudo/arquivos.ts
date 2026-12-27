import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lerData } from './datas';

const EH_TEXTO = /\.(md|mdx|markdown)$/i;
const NOME = /^(?!index\.)[a-z0-9]+(-[a-z0-9]+)*\.md$/;
const DATA = /^(pensadoEm|revistoEm):[ \t]*(["']?)([^"'#\n]*?)\2[ \t]*(#.*)?$/gm;

/**
 * Confere o que o Astro deixaria passar sem avisar: nomes que ele ignora ou que mudam no endereço,
 * e dias que não existem, como 2026-02-31, que o YAML transforma em 3 de março.
 */
export function conferirTexto(pasta: string, nome: string, texto: string): void {
  if (!EH_TEXTO.test(nome)) return;
  const arquivo = `${pasta}/${nome}`;
  if (!NOME.test(nome)) {
    throw new Error(
      `${arquivo}: nome inválido. O nome vira o endereço: use só letras minúsculas sem acento, números e hífen, como entidade-rica.md, sem subpastas`,
    );
  }
  const cabecalho = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  for (const [, campo, , valor] of cabecalho.replaceAll('\r', '').matchAll(DATA)) {
    if (!valor.trim()) continue; // Campo vazio: quem avisa é a validação dos campos.
    try {
      lerData(valor.trim());
    } catch {
      throw new Error(`${arquivo}: data inválida em ${campo}: use o formato AAAA-MM-DD e um dia que exista`);
    }
  }
}

export async function conferirPasta(raiz: string, pasta: string): Promise<void> {
  const nomes = await readdir(join(raiz, pasta), { recursive: true });
  for (const nome of nomes.filter((nome) => EH_TEXTO.test(nome))) {
    conferirTexto(pasta, nome, await readFile(join(raiz, pasta, nome), 'utf8'));
  }
}
