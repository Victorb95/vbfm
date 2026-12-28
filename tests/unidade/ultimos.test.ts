import { expect, test } from 'vitest';
import { maisNovos } from '../../src/conteudo/ultimos';

const texto = (nome: string, dia: string) => ({ nome, data: new Date(dia) });
const nomes = (textos: { nome: string }[]) => textos.map(({ nome }) => nome);

test('junta os grupos do mais novo para o mais antigo', () => {
  const posts = [texto('post novo', '2026-12-27'), texto('post antigo', '2026-10-01')];
  const notas = [texto('nota', '2026-11-15')];
  expect(nomes(maisNovos([posts, notas], 6))).toEqual(['post novo', 'nota', 'post antigo']);
});

test('no mesmo dia, segue a ordem dos grupos e a ordem dentro de cada um', () => {
  const dia = '2026-12-27';
  const grupos = [[texto('post a', dia), texto('post b', dia)], [texto('projeto', dia)], [texto('nota', dia)]];
  expect(nomes(maisNovos(grupos, 6))).toEqual(['post a', 'post b', 'projeto', 'nota']);
});

test('para no limite e aceita grupos vazios', () => {
  const posts = [texto('a', '2026-12-03'), texto('b', '2026-12-02'), texto('c', '2026-12-01')];
  expect(nomes(maisNovos([[], posts, []], 2))).toEqual(['a', 'b']);
  expect(maisNovos([[], []], 2)).toEqual([]);
});
