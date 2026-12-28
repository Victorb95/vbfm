import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lerData } from './datas';

const EH_TEXTO = /\.(md|mdx|markdown)$/i;
const NOME = /^(?!index\.)[a-z0-9]+(-[a-z0-9]+)*\.md$/;
const DATA = /^(pensadoEm|revistoEm|traduzidoEm):[ \t]*(["']?)([^"'#\n]*?)\2[ \t]*(#.*)?$/gm;

const CODIGO = /^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$|`[^`\n]*`/gm;
/** O texto sem os trechos de código, onde links e subtítulos não valem. */
export const semCodigo = (texto: string) => texto.replaceAll('\r', '').replace(CODIGO, '');

const IMAGEM_LOCAL = /<img\b[^>]*\bsrc\s*=\s*["']?(?!https?:|\/|data:)[^"'\s>]/i;

/**
 * Confere o que o Astro deixaria passar sem avisar: nomes que ele ignora ou que mudam no endereço,
 * um segundo título na página, imagens que sairiam quebradas e dias que não existem, como 2026-02-31, que o YAML transforma em 3 de março.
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

  const corpo = semCodigo(texto).replace(/^---\n[\s\S]*?\n---/, '');
  if (/^# /m.test(corpo)) {
    throw new Error(`${arquivo}: o título já vem do campo titulo. No texto, use subtítulos com ##`);
  }
  if (IMAGEM_LOCAL.test(corpo)) {
    throw new Error(`${arquivo}: escreva a imagem em Markdown, como ![descrição](./foto.png), em vez de <img>`);
  }
}

export async function conferirPasta(raiz: string, pasta: string): Promise<void> {
  const nomes = await readdir(join(raiz, pasta), { recursive: true }).catch((erro: NodeJS.ErrnoException) => {
    // As pastas das traduções podem não existir enquanto não há tradução.
    if (erro.code === 'ENOENT' && /^(en|es)\//.test(pasta)) return [];
    throw erro;
  });
  for (const nome of nomes.filter((nome) => EH_TEXTO.test(nome))) {
    conferirTexto(pasta, nome, await readFile(join(raiz, pasta, nome), 'utf8'));
  }
}
