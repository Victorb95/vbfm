import { expect, test } from 'vitest';
import { minutosDeLeitura } from '../../src/conteudo/leitura';

const palavras = (quantas: number) => Array(quantas).fill('palavra').join(' ');
const codigo = (linhas: string[]) => ['```ts', ...linhas, '```'].join('\n');
const linhas = (quantas: number) => Array(quantas).fill('let a = 1;');

test.each([
  ['texto vazio', '', 1],
  ['200 palavras', palavras(200), 1],
  ['201 palavras', palavras(201), 2],
  ['30 linhas de código', codigo(linhas(30)), 1],
  ['31 linhas de código', codigo(linhas(31)), 2],
  ['palavras e código juntos', `${palavras(200)}\n\n${codigo(linhas(1))}`, 2],
  ['linhas em branco no código', codigo([...linhas(15), ...Array(20).fill(''), ...linhas(15)]), 1],
])('%s', (_nome, texto, minutos) => {
  expect(minutosDeLeitura(texto)).toBe(minutos);
});

test('conta o que se lê em títulos, listas, tabelas, citações e código no meio da frase', () => {
  const texto = ['## Um dois', '- três\n- quatro', '> cinco `seis`', '| sete |\n| --- |\n| oito |', palavras(192)];
  expect(minutosDeLeitura(texto.join('\n\n'))).toBe(1);
  expect(minutosDeLeitura([...texto, 'nove'].join('\n\n'))).toBe(2);
});

test('não conta marcação, endereços de links, HTML nem sinais soltos', () => {
  const texto = `${palavras(198)} [um](https://exemplo.dev/a "um título longo") — **do**is\n\n<div class="a b c"></div>`;
  expect(minutosDeLeitura(texto)).toBe(1);
});
