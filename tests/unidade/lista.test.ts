import { expect, test } from 'vitest';
import { agruparAssuntos } from '../../src/conteudo/assuntos';
import { combina, urlsVisiveis } from '../../src/conteudo/lista';

test('junta o mesmo assunto escrito de jeitos diferentes', () => {
  expect(agruparAssuntos(['Modelagem', ' modelagem', 'DDD'])).toEqual([
    { chave: 'ddd', nome: 'DDD' },
    { chave: 'modelagem', nome: 'Modelagem' },
  ]);
});

test('ignora acento ao juntar e mostra a primeira letra maiúscula', () => {
  expect(agruparAssuntos(['programação', 'Programacao'])).toEqual([{ chave: 'programacao', nome: 'Programação' }]);
});

const itens = [
  { url: '/artigos/a', assuntos: ['modelagem'] },
  { url: '/artigos/b', assuntos: ['ddd'] },
];

test.each([
  ['sem filtro', {}, ['/artigos/a', '/artigos/b']],
  ['por assunto', { assunto: 'ddd' }, ['/artigos/b']],
  ['pela busca', { encontradas: ['/artigos/a'] }, ['/artigos/a']],
  ['pelos dois', { assunto: 'ddd', encontradas: ['/artigos/a'] }, []],
])('mostra os textos certos %s', (_nome, filtro, esperado) => {
  expect(urlsVisiveis(itens, filtro)).toEqual(esperado);
});

test.each([
  ['docker', 'Antes do princípio', false],
  ['docker', 'Ver logs do Docker', true],
  ['PEDIDO', 'Um pedido.', true],
  ['pedidos', 'Um pedido.', true],
  ['programacao', 'Sobre programação', true],
  ['prog', 'Sobre programação', true],
  ['pedido docker', 'O dono do pedido', false],
  ['ia', 'Um dia comum', false],
  ['c#', 'Código em C#', true],
])('a busca por "%s" em "%s" dá %s', (termo, texto, esperado) => {
  expect(combina(termo, texto)).toBe(esperado);
});
