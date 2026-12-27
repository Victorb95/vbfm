import { expect, test } from 'vitest';
import { conferirSubstituicoes } from '../../src/conteudo/referencias';

test('aponta o arquivo que cita um artigo inexistente', () => {
  expect(() => conferirSubstituicoes([{ id: 'a', substituidoPor: 'x' }])).toThrow(
    'artigos/a.md aponta para "x", que não existe',
  );
});

test('aponta o artigo que substitui a si mesmo', () => {
  expect(() => conferirSubstituicoes([{ id: 'a', substituidoPor: 'a' }])).toThrow(
    'artigos/a.md aponta para ele mesmo',
  );
});

test('aceita artigos que apontam para outro existente', () => {
  expect(() => conferirSubstituicoes([{ id: 'a', substituidoPor: 'b' }, { id: 'b' }])).not.toThrow();
});
