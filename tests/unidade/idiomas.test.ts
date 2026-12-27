import { expect, test } from 'vitest';
import { idiomaDoCaminho } from '../../src/idiomas/idioma';
import { naOutraLingua, rota } from '../../src/idiomas/rotas';

test.each([
  ['/en', 'en'],
  ['/en.html', 'en'],
  ['/en/about', 'en'],
  ['/', 'pt'],
  ['/entrar', 'pt'],
  ['/entrar.html', 'pt'],
])('a língua de %s é %s', (caminho, idioma) => {
  expect(idiomaDoCaminho(caminho)).toBe(idioma);
});

test('monta o endereço de cada página nas duas línguas', () => {
  expect(rota('en', 'artigos', 'rich-entity')).toBe('/en/articles/rich-entity');
  expect(rota('pt', 'artigos', 'entidade-rica')).toBe('/artigos/entidade-rica');
  expect(rota('pt', 'rss')).toBe('/rss.xml');
  expect(rota('en', 'rss')).toBe('/en/rss.xml');
});

test.each([
  ['/', '/en'],
  ['/en', '/'],
  ['/sobre', '/en/about'],
  ['/en/sign-in', '/entrar'],
  ['/404', '/en'],
  ['/en/404', '/'],
])('de %s, a outra língua é %s', (caminho, outro) => {
  expect(naOutraLingua(caminho)).toBe(outro);
});
