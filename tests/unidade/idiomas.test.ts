import { expect, test } from 'vitest';
import { idiomaDoArquivo, idiomaDoCaminho } from '../../src/idiomas/idioma';
import { paginaEm, rota } from '../../src/idiomas/rotas';

test.each([
  ['/en', 'en'],
  ['/en.html', 'en'],
  ['/en/about', 'en'],
  ['/es', 'es'],
  ['/es.html', 'es'],
  ['/es/sobre-mi', 'es'],
  ['/esx', 'pt'],
  ['/', 'pt'],
  ['/entrar', 'pt'],
  ['/entrar.html', 'pt'],
])('a língua de %s é %s', (caminho, idioma) => {
  expect(idiomaDoCaminho(caminho)).toBe(idioma);
});

test('monta o endereço de cada página em cada língua', () => {
  expect(rota('en', 'posts', 'rich-entity')).toBe('/en/posts/rich-entity');
  expect(rota('pt', 'posts', 'entidade-rica')).toBe('/posts/entidade-rica');
  expect(rota('es', 'projetos', 'biblioteca')).toBe('/es/proyectos/biblioteca');
  expect(rota('pt', 'rss')).toBe('/rss.xml');
  expect(rota('en', 'rss')).toBe('/en/rss.xml');
});

test.each([
  ['/', '/en', '/es'],
  ['/sobre', '/en/about', '/es/sobre-mi'],
  ['/entrar', '/en/sign-in', '/es/entrar'],
])('%s, %s e %s são a mesma página', (pt, en, es) => {
  for (const caminho of [pt, en, es]) {
    expect([paginaEm('pt', caminho), paginaEm('en', caminho), paginaEm('es', caminho)]).toEqual([pt, en, es]);
  }
});

test.each(['/404', '/en/404', '/es/404', '/banidos'])('%s não tem par em outra língua', (caminho) => {
  expect(paginaEm('es', caminho)).toBeNull();
  expect(paginaEm('en', caminho)).toBeNull();
});

test.each([
  ['src/content/posts/a.md', 'pt'],
  ['src/content/en/posts/a.md', 'en'],
  ['src/content/es/projetos/a.md', 'es'],
])('a língua do arquivo %s é %s', (arquivo, idioma) => {
  expect(idiomaDoArquivo(new URL(`file:///site/${arquivo}`))).toBe(idioma);
});
