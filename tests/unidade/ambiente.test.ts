import { expect, test } from 'vitest';
import { chaveDoRobo, ehProducao, temServidor } from '../../src/ambiente';
import { site } from '../../src/site';

test('só a main é produção', () => {
  expect(ehProducao('main')).toBe(true);
  expect(ehProducao('texto-novo')).toBe(false);
  expect(ehProducao(undefined)).toBe(false);
});

test('os comentários funcionam no endereço oficial e no computador, e não nos endereços de teste', () => {
  expect(temServidor('main')).toBe(true);
  expect(temServidor(undefined)).toBe(true);
  expect(temServidor('claude/teste')).toBe(false);
});

test('o endereço oficial usa a chave do site, o computador a de teste e os endereços de teste nenhuma', () => {
  expect(chaveDoRobo('main')).toBe(site.turnstile);
  expect(chaveDoRobo(undefined)).toMatch(/^1x0+AA$/);
  expect(chaveDoRobo('claude/teste')).toBeUndefined();
});
