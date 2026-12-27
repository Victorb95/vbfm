import { expect, test } from 'vitest';
import { variantes } from '../../src/conteudo/lista';

test.each([
  ['função', 'funcoes'],
  ['funções', 'funcao'],
  ['nível', 'niveis'],
  ['papéis', 'papel'],
  ['imagem', 'imagens'],
  ['imagens', 'imagem'],
  ['erros', 'erro'],
  ['dev', 'devs'],
  ['valor', 'valores'],
  ['valores', 'valor'],
])('para "%s", também procura "%s"', (palavra, outra) => {
  expect(variantes(palavra)).toContain(palavra);
  expect(variantes(palavra)).toContain(outra);
});

test.each([
  ['queries', 'query'],
  ['query', 'queries'],
  ['classes', 'class'],
  ['class', 'classes'],
  ['orders', 'order'],
  ['order', 'orders'],
])('em inglês, para "%s" também procura "%s"', (palavra, outra) => {
  expect(variantes(palavra, 'en')).toContain(palavra);
  expect(variantes(palavra, 'en')).toContain(outra);
});

test('em inglês, não usa os plurais do português', () => {
  expect(variantes('canal', 'en')).not.toContain('canais');
});
