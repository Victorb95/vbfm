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
