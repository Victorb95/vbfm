import { expect, test } from 'vitest';
import { emOrdem } from '../../src/comentarios/arvore';
import type { Comentario } from '../../src/comentarios/tipos';

const criar = (id: string, paiId: string | null = null, nome: string | null = id): Comentario => ({
  id,
  paiId,
  texto: nome && 'oi',
  criadoEm: '2027-01-01T12:00:00.000Z',
  autor: nome === null ? null : { nome, foto: null, dono: false },
  meu: false,
  curtidas: { total: 0, minha: false },
});
const resumir = (lista: Comentario[]) => emOrdem(lista).map(({ comentario, nivel, respondeA }) => [comentario.id, nivel, respondeA]);

test('cada resposta vem logo abaixo de quem ela responde, na ordem de chegada', () => {
  const lista = [criar('a'), criar('b'), criar('a1', 'a'), criar('b1', 'b'), criar('a2', 'a'), criar('a1x', 'a1')];
  expect(resumir(lista)).toEqual([
    ['a', 0, null],
    ['a1', 1, 'a'],
    ['a1x', 2, 'a1'],
    ['a2', 1, 'a'],
    ['b', 0, null],
    ['b1', 1, 'b'],
  ]);
});

test('quem responde ao que foi excluído não cita nome', () => {
  expect(resumir([criar('a', null, null), criar('b', 'a')])).toEqual([
    ['a', 0, null],
    ['b', 1, null],
  ]);
});

test('uma sequência muito longa não trava', () => {
  const lista = Array.from({ length: 20_000 }, (_, i) => criar(`${i}`, i ? `${i - 1}` : null));
  expect(emOrdem(lista).at(-1)!.nivel).toBe(19_999);
});
