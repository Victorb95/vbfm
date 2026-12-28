import { expect, test } from 'vitest';
import { conferirTraducoes, estaAtrasada, juntar } from '../../src/conteudo/traducoes';

const dia = (texto: string) => new Date(texto);

test('aceita traduções de textos que existem, uma para cada', () => {
  expect(() =>
    conferirTraducoes('en', 'posts', ['a', 'b'], [{ id: 'x', traducaoDe: 'a' }, { id: 'b', traducaoDe: 'b' }]),
  ).not.toThrow();
});

test('recusa tradução de um texto que não existe', () => {
  expect(() => conferirTraducoes('en', 'posts', ['a'], [{ id: 'x', traducaoDe: 'y' }])).toThrow(
    'en/posts/x.md: traducaoDe aponta para "y", que não existe',
  );
});

test('diz a pasta da língua que tem o erro', () => {
  expect(() => conferirTraducoes('es', 'posts', ['a'], [{ id: 'x', traducaoDe: 'y' }])).toThrow('es/posts/x.md: ');
});

test('recusa duas traduções do mesmo texto e diz quais são', () => {
  const duas = [{ id: 'x', traducaoDe: 'a' }, { id: 'z', traducaoDe: 'a' }];
  expect(() => conferirTraducoes('en', 'notas', ['a'], duas)).toThrow(
    'en/notas/z.md: "a" já foi traduzido em en/notas/x.md',
  );
});

test('está atrasada só quando o original foi revisto depois da tradução', () => {
  const traduzido = dia('2026-03-10');
  expect(estaAtrasada(dia('2026-03-11'), traduzido)).toBe(true);
  expect(estaAtrasada(dia('2026-03-10'), traduzido)).toBe(false);
  expect(estaAtrasada(dia('2026-03-09'), traduzido)).toBe(false);
  expect(estaAtrasada(undefined, traduzido)).toBe(false);
});

const traducao = { traducaoDe: 'a', traduzidoEm: dia('2026-12-27'), titulo: 'Title' };

test('usa os textos da tradução e o resto do original', () => {
  const original = { titulo: 'Título', resumo: 'Resumo', nivel: 'iniciante', codigo: 'https://exemplo.com' };
  expect(juntar('en/posts/x.md', original, { ...traducao, resumo: 'Summary' })).toEqual({
    titulo: 'Title',
    resumo: 'Summary',
    nivel: 'iniciante',
    codigo: 'https://exemplo.com',
  });
});

test('resumo que falta na tradução não vira o resumo em português', () => {
  expect(juntar('en/notas/x.md', { titulo: 'T', resumo: 'Resumo' }, traducao).resumo).toBeUndefined();
});

test.each(['ondeRoda', 'imagemDescricao'])('pede %s quando o original tem', (campo) => {
  const original: { titulo: string; ondeRoda?: string; imagemDescricao?: string } = { titulo: 'T', [campo]: 'Algo' };
  expect(() => juntar('en/projetos/x.md', original, traducao)).toThrow(`en/projetos/x.md: falta ${campo}`);
  expect(() => juntar('en/projetos/x.md', { titulo: 'T' }, traducao)).not.toThrow();
});
