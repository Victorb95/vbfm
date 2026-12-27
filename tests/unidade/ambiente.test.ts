import { expect, test } from 'vitest';
import { ehProducao, temServidor } from '../../src/ambiente';

test('só a main é produção', () => {
  expect(ehProducao('main')).toBe(true);
  expect(ehProducao('texto-novo')).toBe(false);
  expect(ehProducao(undefined)).toBe(false);
});

test('a conversa funciona no endereço oficial e no computador, e não nos endereços de teste', () => {
  expect(temServidor('main')).toBe(true);
  expect(temServidor(undefined)).toBe(true);
  expect(temServidor('claude/teste')).toBe(false);
});
