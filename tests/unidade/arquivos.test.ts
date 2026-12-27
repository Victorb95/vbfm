import { expect, test } from 'vitest';
import { conferirTexto } from '../../src/conteudo/arquivos';

const bom = '---\ntitulo: A\npensadoEm: 2026-12-27\n---\nTexto';

test.each(['entidade-rica.md', 'foto.png', '.gitkeep', 'c4.md'])('aceita o arquivo %s', (nome) => {
  expect(() => conferirTexto('artigos', nome, bom)).not.toThrow();
});

test.each(['programação.md', 'meu texto.md', 'Pedido.md', 'x.MD', 'x.markdown', '2026/sub.md', 'index.md', '_rascunho.md'])(
  'recusa o nome %s e diz qual é o arquivo',
  (nome) => {
    expect(() => conferirTexto('artigos', nome, bom)).toThrow(`artigos/${nome}: `);
  },
);

test.each(['2026-02-31', '"2026-02-31"', "'12/05/2026'", '2026-02-31 # comentário'])('recusa a data %s', (data) => {
  const texto = bom.replace('2026-12-27', data);
  expect(() => conferirTexto('artigos', 'a.md', texto)).toThrow('artigos/a.md: data inválida em pensadoEm');
});

test('não olha datas fora do cabeçalho', () => {
  expect(() => conferirTexto('artigos', 'a.md', `${bom}\n\npensadoEm: 2026-02-31`)).not.toThrow();
});
