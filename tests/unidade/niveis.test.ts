import { expect, test } from 'vitest';
import { NIVEIS, nomeDoNivel } from '../../src/conteudo/niveis';

test('cada nível tem um nome com acento para mostrar', () => {
  expect(NIVEIS.map(nomeDoNivel)).toEqual(['Nível iniciante', 'Nível intermediário', 'Nível avançado']);
});
