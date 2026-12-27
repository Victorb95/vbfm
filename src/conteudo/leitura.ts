import { markdownToMdast } from 'satteri';

const PALAVRAS_POR_MINUTO = 200;
const SEGUNDOS_POR_LINHA_DE_CODIGO = 2;

type No = { type: string; value?: string; children?: readonly No[] };

// Trechos no meio da frase não separam palavras: "**do**is" é uma só.
const BLOCOS = new Set(['paragraph', 'heading', 'tableCell', 'break']);

/** Minutos inteiros para ler o texto, no mínimo 1. O código conta por linha, porque se lê mais devagar. */
export function minutosDeLeitura(markdown: string): number {
  let texto = '';
  let linhasDeCodigo = 0;

  function percorrer(no: No) {
    if (no.type === 'code') {
      linhasDeCodigo += no.value!.split('\n').filter((linha) => linha.trim()).length;
    } else if (no.type === 'text' || no.type === 'inlineCode') {
      texto += no.value;
    }
    no.children?.forEach(percorrer);
    if (BLOCOS.has(no.type)) texto += ' ';
  }
  percorrer(markdownToMdast(markdown) as No);

  const palavras = texto.split(/\s+/).filter((parte) => /[\p{L}\p{N}]/u.test(parte)).length;
  const segundos = (palavras * 60) / PALAVRAS_POR_MINUTO + linhasDeCodigo * SEGUNDOS_POR_LINHA_DE_CODIGO;
  return Math.max(1, Math.ceil(segundos / 60));
}
