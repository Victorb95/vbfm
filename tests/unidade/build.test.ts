import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { site } from '../../src/site';

const completo = {
  titulo: 'Um artigo',
  resumo: 'Um resumo.',
  assuntos: '[Modelagem]',
  nivel: 'iniciante',
  pensadoEm: '2026-12-27',
  pergunta: 'E você?',
};

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'vbfm-'));
  for (const tipo of ['artigos', 'notas', 'projetos']) mkdirSync(join(pasta, tipo));
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

function construir(arquivo: string, campos: Record<string, string>, branch?: string) {
  const yaml = Object.entries(campos).map(([chave, valor]) => `${chave}: ${valor}`);
  writeFileSync(join(pasta, arquivo), ['---', ...yaml, '---', 'Texto.', ''].join('\n'));
  const { status, stdout, stderr } = spawnSync(
    'npx',
    ['astro', 'build', '--outDir', join(pasta, 'dist')],
    { env: { ...process.env, CONTEUDO: pasta, WORKERS_CI_BRANCH: branch }, encoding: 'utf8' },
  );
  return { status, saida: stdout + stderr };
}

const { pensadoEm: _, ...semData } = completo;
const { nivel: __, ...semNivel } = completo;
const projeto = { titulo: 'P', resumo: 'R', pensadoEm: '2026-12-27', pergunta: 'E você?' };

test('publica um artigo completo', { timeout: 60_000 }, () => {
  expect(construir('artigos/bom.md', completo)).toMatchObject({ status: 0 });
  expect(existsSync(join(pasta, 'dist/pecas.html'))).toBe(true);
  // O servidor usa esta lista para saber quais artigos aceitam comentários.
  expect(JSON.parse(readFileSync(join(pasta, 'dist/artigos/titulos.json'), 'utf8'))).toEqual({ bom: 'Um artigo' });
});

test('campo opcional deixado em branco é como se não existisse', { timeout: 60_000 }, () => {
  const campos = { ...completo, revistoEm: '', substituidoPor: '' };
  expect(construir('artigos/bom.md', campos)).toMatchObject({ status: 0 });
  const vazios = { endereco: '', ondeRoda: '""', codigo: '', imagem: '', imagemDescricao: '' };
  expect(construir('projetos/bom.md', { ...projeto, ...vazios })).toMatchObject({ status: 0 });
  expect(construir('notas/boa.md', { titulo: 'N', pensadoEm: '2026-12-27', resumo: '', assuntos: '' })).toMatchObject({ status: 0 });
});

test('na main, o site pode ser indexado e o menu esconde tipos vazios', { timeout: 60_000 }, () => {
  expect(construir('artigos/bom.md', completo, 'main').status).toBe(0);
  const inicio = readFileSync(join(pasta, 'dist/index.html'), 'utf8');
  expect(inicio).not.toContain('noindex');
  expect(inicio).toContain('href="/artigos"');
  expect(inicio).not.toContain('href="/notas"');
  expect(inicio).not.toContain('href="/projetos"');
  expect(existsSync(join(pasta, 'dist/pecas.html'))).toBe(false);
  // Sem a chave do Turnstile, ninguém conseguiria enviar. Com ela, o e-mail dá lugar aos comentários.
  const artigo = readFileSync(join(pasta, 'dist/artigos/bom.html'), 'utf8');
  expect(artigo.includes('id="comentarios"')).toBe(site.turnstile !== undefined);
  expect(inicio).not.toMatch(/<h2[^>]*>(Notas|Projetos)</);
});

test('no endereço de teste, o artigo avisa que os comentários estão desligados', { timeout: 60_000 }, () => {
  expect(construir('artigos/bom.md', completo, 'uma-branch').status).toBe(0);
  const artigo = readFileSync(join(pasta, 'dist/artigos/bom.html'), 'utf8');
  expect(artigo).toContain('Os comentários ficam desligados neste endereço de teste.');
  expect(artigo).not.toContain('id="comentarios"');
  expect(artigo).not.toContain('id="conta-no-topo"');
});

test('as páginas fixas não têm trechos entre colchetes esquecidos', { timeout: 60_000 }, () => {
  const saida = join(pasta, 'dist');
  expect(spawnSync('npx', ['astro', 'build', '--outDir', saida]).status).toBe(0);
  const paginas = readdirSync(saida, { recursive: true, encoding: 'utf8' }).filter(
    // Os artigos ficam de fora: neles, colchetes são texto normal, como em `itens[0]`.
    (nome) => nome.endsWith('.html') && !nome.includes('/'),
  );
  expect(paginas).toContain('sobre.html');
  for (const pagina of paginas) {
    const html = readFileSync(join(saida, pagina), 'utf8').replace(/<(pre|script|style)[\s\S]*?<\/\1>/g, '');
    expect(html.replace(/<[^>]+>/g, '').match(/\[[^\]]+\]/g), pagina).toBeNull();
  }
});

test.each([
  ['sem pensadoEm', 'artigos/ruim.md', semData, 'AAAA-MM-DD'],
  ['com data brasileira', 'artigos/ruim.md', { ...completo, pensadoEm: '12/05/2026' }, 'AAAA-MM-DD'],
  ['com dia que não existe', 'artigos/ruim.md', { ...completo, pensadoEm: '2026-02-31' }, 'AAAA-MM-DD'],
  ['com acento no nome do arquivo', 'artigos/programação.md', completo, 'nome'],
  ['com campo desconhecido', 'artigos/ruim.md', { ...completo, asunto: 'x' }, 'asunto'],
  ['sem nenhum assunto', 'artigos/ruim.md', { ...completo, assuntos: '[]' }, 'assuntos'],
  ['sem nível', 'artigos/ruim.md', semNivel, 'nivel'],
  ['com nível que não existe', 'artigos/ruim.md', { ...completo, nivel: 'médio' }, 'nivel'],
  ['revisto antes de pensado', 'artigos/ruim.md', { ...completo, revistoEm: '2026-01-01' }, 'revistoEm'],
  ['trocado por artigo inexistente', 'artigos/ruim.md', { ...completo, substituidoPor: 'x' }, 'que não existe'],
  ['com imagem sem descrição', 'projetos/ruim.md', { ...projeto, imagem: './foto.png' }, 'imagemDescricao'],
])('não publica texto %s e diz qual arquivo corrigir', { timeout: 60_000 }, (_nome, arquivo, campos, motivo) => {
  if (arquivo.startsWith('projetos')) {
    writeFileSync(
      join(pasta, 'projetos/foto.png'),
      Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
    );
  }
  const { status, saida } = construir(arquivo, campos);
  expect(status).toBe(1);
  expect(saida).toContain(arquivo);
  expect(saida).toContain(motivo);
});
