import { expect, test } from 'vitest';
import { chaveDe, enderecoDaChave } from '../../src/comentarios/alvo';
import { destinosDe } from '../../src/conteudo/ligacoes';

test.each([
  ['[a](/posts/x)', 'pt', 'posts', 'x'],
  ['[a](/projetos/x#parte)', 'pt', 'projetos', 'x'],
  ['[a](https://vbfm.dev/notas/x "título")', 'pt', 'notas', 'x'],
  ['[a](/en/notes/x)', 'en', 'notas', 'x'],
  ['[a](/es/proyectos/x)', 'es', 'projetos', 'x'],
  ['[a][b]\n\n[b]: /posts/x', 'pt', 'posts', 'x'],
  ['<a href="/posts/x">a</a>', 'pt', 'posts', 'x'],
])('acha o texto citado em %s', (corpo, idioma, pasta, id) => {
  expect(destinosDe(corpo)).toEqual([{ idioma, pasta, id }]);
});

test.each([
  '[a](https://outro.com/posts/x)',
  '[a](/posts)',
  '[a](#parte)',
  '[a](https://)',
  '`[a](/posts/x)`',
  '```md\n[a](/posts/x)\n```',
  'fale de /posts/x',
])('não vê texto citado em %j', (corpo) => {
  expect(destinosDe(corpo)).toEqual([]);
});

test('cada texto tem uma chave de comentários, que leva de volta ao endereço', () => {
  expect(chaveDe('posts', 'x')).toBe('x');
  expect(enderecoDaChave('x')).toBe('/posts/x');
  expect(enderecoDaChave(chaveDe('notas', 'x'))).toBe('/notas/x');
  expect(enderecoDaChave(chaveDe('projetos', 'x-y'))).toBe('/projetos/x-y');
});
