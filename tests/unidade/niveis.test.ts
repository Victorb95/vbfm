import { expect, test } from 'vitest';
import { NIVEIS, nomeDoNivel } from '../../src/conteudo/niveis';

test('cada nível tem um nome com acento para mostrar', () => {
  expect(NIVEIS.map((nivel) => nomeDoNivel(nivel))).toEqual(['Nível iniciante', 'Nível intermediário', 'Nível avançado']);
});

test('cada nível tem um nome em inglês', () => {
  expect(NIVEIS.map((nivel) => nomeDoNivel(nivel, 'en'))).toEqual(['Beginner level', 'Intermediate level', 'Advanced level']);
});

test('cada nível tem um nome em espanhol', () => {
  expect(NIVEIS.map((nivel) => nomeDoNivel(nivel, 'es'))).toEqual(['Nivel principiante', 'Nivel intermedio', 'Nivel avanzado']);
});
