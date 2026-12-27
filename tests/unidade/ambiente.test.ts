import { expect, test } from 'vitest';
import { ehProducao } from '../../src/ambiente';

test('só a main é produção', () => {
  expect(ehProducao('main')).toBe(true);
  expect(ehProducao('texto-novo')).toBe(false);
  expect(ehProducao(undefined)).toBe(false);
});
