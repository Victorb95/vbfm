import { expect, test } from 'vitest';
import { conferirTexto } from '../../src/conteudo/arquivos';

const bom = '---\ntitulo: A\npensadoEm: 2026-12-27\n---\nTexto';

test.each(['entidade-rica.md', 'foto.png', '.gitkeep', 'c4.md'])('aceita o arquivo %s', (nome) => {
  expect(() => conferirTexto('posts', nome, bom)).not.toThrow();
});

test.each(['programação.md', 'meu texto.md', 'Pedido.md', 'x.MD', 'x.markdown', '2026/sub.md', 'index.md', '_rascunho.md'])(
  'recusa o nome %s e diz qual é o arquivo',
  (nome) => {
    expect(() => conferirTexto('posts', nome, bom)).toThrow(`posts/${nome}: `);
  },
);

test.each(['2026-02-31', '"2026-02-31"', "'12/05/2026'", '2026-02-31 # comentário'])('recusa a data %s', (data) => {
  const texto = bom.replace('2026-12-27', data);
  expect(() => conferirTexto('posts', 'a.md', texto)).toThrow('posts/a.md: data inválida em pensadoEm');
});

test('confere também a data da tradução', () => {
  const texto = bom.replace('pensadoEm: 2026-12-27', 'traduzidoEm: 2026-02-31');
  expect(() => conferirTexto('en/posts', 'a.md', texto)).toThrow('en/posts/a.md: data inválida em traduzidoEm');
});

test('não olha datas fora do cabeçalho', () => {
  expect(() => conferirTexto('posts', 'a.md', `${bom}\n\npensadoEm: 2026-02-31`)).not.toThrow();
});

test('recusa título de nível 1 no texto, que repetiria o do campo titulo', () => {
  expect(() => conferirTexto('posts', 'a.md', `${bom}\n\n# Outro título`)).toThrow('posts/a.md: ');
  expect(() => conferirTexto('posts', 'a.md', `${bom}\n\n## Subtítulo`)).not.toThrow();
  expect(() => conferirTexto('posts', 'a.md', `${bom}\n\n\`\`\`bash\n# comentário\n\`\`\``)).not.toThrow();
});

test('recusa imagem do computador escrita em HTML, que sairia quebrada', () => {
  const com = (html: string) => () => conferirTexto('posts', 'a.md', `${bom}\n\n${html}`);
  expect(com('<img src="./foto.png" alt="x">')).toThrow('posts/a.md: ');
  expect(com("<img alt='x' src='foto.png'>")).toThrow('posts/a.md: ');
  expect(com('<img src="https://exemplo.com/foto.png" alt="x">')).not.toThrow();
  expect(com('![x](./foto.png)')).not.toThrow();
  expect(com('A tag `<img src="foto.png">` mostra uma imagem.')).not.toThrow();
});
