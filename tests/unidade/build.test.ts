import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { site } from '../../src/site';

const completo = {
  tipo: 'artigo',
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
  for (const tipo of ['posts', 'notas', 'projetos']) mkdirSync(join(pasta, tipo));
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

function gravar(arquivo: string, campos: Record<string, string>, corpo = 'Texto.') {
  const yaml = Object.entries(campos).map(([chave, valor]) => `${chave}: ${valor}`);
  mkdirSync(dirname(join(pasta, arquivo)), { recursive: true });
  writeFileSync(join(pasta, arquivo), ['---', ...yaml, '---', corpo, ''].join('\n'));
}

function construir(arquivo: string, campos: Record<string, string>, branch?: string) {
  gravar(arquivo, campos);
  const { status, stdout, stderr } = spawnSync(
    'npx',
    ['astro', 'build', '--outDir', join(pasta, 'dist')],
    { env: { ...process.env, CONTEUDO: pasta, WORKERS_CI_BRANCH: branch }, encoding: 'utf8' },
  );
  return { status, saida: stdout + stderr };
}

const { pensadoEm: _, ...semData } = completo;
const { nivel: __, ...semNivel } = completo;
const { tipo: ___, ...semTipo } = completo;
const solto = { tipo: 'pensando-alto', titulo: 'Um pensamento', pensadoEm: '2026-12-28' };
const traducao = {
  traducaoDe: 'bom',
  traduzidoEm: '2026-12-27',
  titulo: 'An article',
  resumo: 'A summary.',
  assuntos: '[Modeling]',
  pergunta: 'And you?',
};
const lerPagina = (nome: string) => readFileSync(join(pasta, 'dist', nome), 'utf8');
const projeto = { titulo: 'P', resumo: 'R', pensadoEm: '2026-12-27', pergunta: 'E você?' };

test('publica um artigo completo', { timeout: 60_000 }, () => {
  expect(construir('posts/bom.md', completo)).toMatchObject({ status: 0 });
  expect(existsSync(join(pasta, 'dist/pecas.html'))).toBe(true);
  // O servidor usa esta lista para saber quais posts aceitam comentários.
  expect(JSON.parse(readFileSync(join(pasta, 'dist/titulos.json'), 'utf8'))).toEqual({ bom: 'Um artigo' });
});

test('pensando alto só precisa de título e data, e aceita comentários', { timeout: 60_000 }, () => {
  gravar('en/posts/good.md', { traducaoDe: 'bom', traduzidoEm: '2026-12-28', titulo: 'A thought' });
  expect(construir('posts/bom.md', { ...solto, pergunta: 'Pergunta em português?' }, 'main')).toMatchObject({ status: 0 });
  expect(JSON.parse(lerPagina('titulos.json'))).toEqual({ bom: 'Um pensamento' });
  expect(lerPagina('posts/bom.html')).toContain('Pensando alto');
  expect(lerPagina('posts/bom.html')).toContain('id="comentarios"');
  expect(lerPagina('en/posts/good.html')).toContain('Think differently? Tell me.');
  expect(lerPagina('en/posts/good.html')).not.toContain('Pergunta em português?');
  expect(lerPagina('index.html')).toContain('Um pensamento');
});

test('quem é citado mostra quem o cita, e um link para um texto que não existe não publica', { timeout: 60_000 }, () => {
  gravar('projetos/bom.md', projeto, 'Veja [o artigo](/posts/bom).');
  gravar('notas/boa.md', { titulo: 'Uma nota', pensadoEm: '2026-12-27' }, 'Veja [o projeto](/projetos/bom).');
  expect(construir('posts/bom.md', completo, 'main')).toMatchObject({ status: 0 });
  expect(lerPagina('posts/bom.html')).toMatch(/Continue por aqui[\s\S]*Projeto[\s\S]*href="\/projetos\/bom"/);
  expect(lerPagina('projetos/bom.html')).toMatch(/Continue por aqui[\s\S]*Nota[\s\S]*href="\/notas\/boa"/);
  expect(lerPagina('notas/boa.html')).not.toContain('Continue por aqui');
  for (const pagina of ['posts/bom.html', 'projetos/bom.html', 'notas/boa.html']) {
    expect(lerPagina(pagina), pagina).toContain('id="comentarios"');
  }
  expect(JSON.parse(lerPagina('titulos.json'))).toEqual({ bom: 'Um artigo', 'notas.boa': 'Uma nota', 'projetos.bom': 'P' });

  gravar('notas/boa.md', { titulo: 'Uma nota', pensadoEm: '2026-12-27' }, 'Veja [o projeto](/projetos/bon).');
  const { status, saida } = construir('posts/bom.md', completo);
  expect(status).toBe(1);
  expect(saida).toContain('notas/boa.md: o link /projetos/bon não leva a nenhum texto');
});

test('campo opcional deixado em branco é como se não existisse', { timeout: 60_000 }, () => {
  const campos = { ...completo, revistoEm: '', substituidoPor: '' };
  expect(construir('posts/bom.md', campos)).toMatchObject({ status: 0 });
  const vazios = { endereco: '', ondeRoda: '""', codigo: '', imagem: '', imagemDescricao: '' };
  expect(construir('projetos/bom.md', { ...projeto, ...vazios })).toMatchObject({ status: 0 });
  expect(construir('notas/boa.md', { titulo: 'N', pensadoEm: '2026-12-27', resumo: '', assuntos: '' })).toMatchObject({ status: 0 });
});

test('na main, o site pode ser indexado e o menu esconde tipos vazios', { timeout: 60_000 }, () => {
  expect(construir('posts/bom.md', completo, 'main').status).toBe(0);
  const inicio = readFileSync(join(pasta, 'dist/index.html'), 'utf8');
  expect(inicio).not.toContain('noindex');
  expect(inicio).toContain('href="/posts"');
  expect(inicio).not.toContain('href="/notas"');
  expect(inicio).not.toContain('href="/projetos"');
  expect(existsSync(join(pasta, 'dist/pecas.html'))).toBe(false);
  // Sem a chave do Turnstile, ninguém conseguiria enviar. Com ela, o e-mail dá lugar aos comentários.
  const artigo = readFileSync(join(pasta, 'dist/posts/bom.html'), 'utf8');
  expect(artigo.includes('id="comentarios"')).toBe(site.turnstile !== undefined);
  expect(inicio).not.toMatch(/<h2[^>]*>(Notas|Projetos)</);
});

test('no endereço de teste, o artigo avisa que os comentários estão desligados', { timeout: 60_000 }, () => {
  expect(construir('posts/bom.md', completo, 'uma-branch').status).toBe(0);
  const artigo = readFileSync(join(pasta, 'dist/posts/bom.html'), 'utf8');
  expect(artigo).toContain('Os comentários e as curtidas ficam desligados neste endereço de teste.');
  expect(artigo).not.toContain('id="comentarios"');
  expect(artigo).not.toContain('id="conta-no-topo"');
});

test('as páginas fixas não têm trechos entre colchetes nem links quebrados', { timeout: 60_000 }, () => {
  const saida = join(pasta, 'dist');
  expect(spawnSync('npx', ['astro', 'build', '--outDir', saida]).status).toBe(0);
  const paginas = readdirSync(saida, { recursive: true, encoding: 'utf8' }).filter(
    // Os posts ficam de fora: neles, colchetes são texto normal, como em `itens[0]`.
    (nome) => nome.endsWith('.html') && !nome.replace(/^(en|es)\//, '').includes('/'),
  );
  expect(paginas).toContain('sobre.html');
  expect(paginas).toContain('en/about.html');
  expect(paginas).toContain('es/sobre-mi.html');
  for (const pagina of paginas) {
    const html = readFileSync(join(saida, pagina), 'utf8').replace(/<(pre|script|style)[\s\S]*?<\/\1>/g, '');
    expect(html.replace(/<[^>]+>/g, '').match(/\[[^\]]+\]/g), pagina).toBeNull();
    const principal = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
    for (const [, link] of principal.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) {
      if (link.startsWith('/api/')) continue; // Quem responde é o servidor.
      const arquivo = link === '/' ? 'index.html' : `${link.slice(1)}.html`;
      expect(existsSync(join(saida, arquivo)), `${pagina} -> ${link}`).toBe(true);
    }
  }
});

test('sem nenhuma tradução, as outras línguas ficam escondidas', { timeout: 60_000 }, () => {
  expect(construir('posts/bom.md', completo, 'main').status).toBe(0);
  const inicio = lerPagina('index.html');
  expect(inicio).not.toContain('href="/en"');
  expect(inicio).not.toContain('href="/es"');
  expect(inicio).not.toContain('hreflang');
  expect(lerPagina('en.html')).toContain('noindex');
  expect(lerPagina('es.html')).toContain('noindex');
  expect(lerPagina('es.html')).not.toContain('hreflang="x-default"');
  // Quem abre o endereço de uma língua escondida ainda consegue voltar.
  expect(lerPagina('en.html')).toContain('href="/"');
  expect(lerPagina('es.html')).toMatch(/<nav class="lingua"[\s\S]*href="\/"/);
});

test('a primeira tradução mostra a língua dela, e cada versão fica no seu endereço', { timeout: 60_000 }, () => {
  gravar('en/posts/bom.md', traducao);
  expect(construir('posts/bom.md', completo, 'main')).toMatchObject({ status: 0 });
  // O espanhol, sem textos, continua escondido.
  expect(lerPagina('index.html')).not.toContain('href="/es"');
  expect(lerPagina('es.html')).toContain('noindex');
  for (const pagina of ['index.html', 'en.html']) {
    expect(lerPagina(pagina).match(/<link rel="alternate" hreflang="[^"]+"/g)).toHaveLength(3);
    expect(lerPagina(pagina)).not.toContain('noindex');
  }
  expect(lerPagina('index.html')).toContain('<link rel="canonical" href="https://vbfm.dev/">');
  // Os dois arquivos têm o mesmo nome.
  expect(lerPagina('posts/bom.html')).toMatch(/<a [^>]*href="\/en\/posts\/bom"/);
  expect(lerPagina('en/posts/bom.html')).toMatch(/<a [^>]*href="\/posts\/bom"/);
  expect(JSON.parse(lerPagina('titulos.json'))).toEqual({ bom: 'Um artigo' });
});

test('texto em português e em espanhol liga só as versões que existem', { timeout: 60_000 }, () => {
  gravar('es/posts/bueno.md', { ...traducao, titulo: 'Un artículo' });
  gravar('en/notas/good.md', { traducaoDe: 'boa', traduzidoEm: '2026-12-27', titulo: 'N' });
  gravar('notas/boa.md', { titulo: 'N', pensadoEm: '2026-12-27' });
  expect(construir('posts/bom.md', completo, 'main')).toMatchObject({ status: 0 });
  const linguas = (pagina: string) => [...lerPagina(pagina).matchAll(/<link rel="alternate" hreflang="([^"]+)"/g)].map(([, lingua]) => lingua);
  expect(linguas('index.html')).toEqual(['pt-BR', 'en', 'es', 'x-default']);
  for (const pagina of ['posts/bom.html', 'es/posts/bueno.html']) {
    expect(linguas(pagina), pagina).toEqual(['pt-BR', 'es', 'x-default']);
    expect(lerPagina(pagina), pagina).toContain('href="/en/posts?untranslated=1"');
  }
  expect(lerPagina('es/posts/bueno.html')).not.toContain('noindex');
});

test('artigo em inglês trocado por um que só existe em português leva a ele e avisa', { timeout: 60_000 }, () => {
  gravar('posts/novo.md', { ...completo, titulo: 'O novo' });
  gravar('en/posts/good.md', traducao);
  expect(construir('posts/bom.md', { ...completo, substituidoPor: 'novo' })).toMatchObject({ status: 0 });
  expect(lerPagina('en/posts/good.html')).toMatch(/<a href="\/posts\/novo" hreflang="pt-BR" lang="pt-BR">O novo<\/a> \(in Portuguese\)/);
});

test('nota traduzida sem resumo não mostra o resumo em português', { timeout: 60_000 }, () => {
  gravar('en/notas/good.md', { traducaoDe: 'boa', traduzidoEm: '2026-12-27', titulo: 'N' });
  const nota = { titulo: 'N', pensadoEm: '2026-12-27', resumo: 'Resumo em português.' };
  expect(construir('notas/boa.md', nota)).toMatchObject({ status: 0 });
  expect(lerPagina('notas.html')).toContain('Resumo em português.');
  expect(lerPagina('en/notes.html')).not.toContain('Resumo em português.');
  expect(lerPagina('en/notes/good.html')).not.toContain('Resumo em português.');
  // Só há uma nota em inglês, então a lista de posts avisa em vez de mostrar uma busca vazia.
  expect(lerPagina('en/posts.html')).toContain('I haven’t published any posts in English yet.');
  expect(lerPagina('en/posts.html')).not.toContain('type="search"');
});

const projetoEn = { traducaoDe: 'bom', traduzidoEm: '2026-12-27', titulo: 'P', resumo: 'S', pergunta: 'And you?' };

test.each([
  ['de um texto que não existe', 'en/posts/ruim.md', { ...traducao, traducaoDe: 'x' }, 'que não existe'],
  ['com dia que não existe', 'en/posts/ruim.md', { ...traducao, traduzidoEm: '2026-02-31' }, 'traduzidoEm'],
  ['com campo que vem do original', 'en/posts/ruim.md', { ...traducao, nivel: 'iniciante' }, 'nivel'],
  ['de artigo sem resumo', 'en/posts/ruim.md', { ...traducao, resumo: '' }, 'falta resumo'],
  ['de artigo sem assuntos', 'en/posts/ruim.md', { ...traducao, assuntos: '[]' }, 'falta assuntos'],
  ['de artigo sem pergunta', 'en/posts/ruim.md', { ...traducao, pergunta: '' }, 'falta pergunta'],
  ['repetida', 'en/posts/ruim.md', traducao, 'en/posts/outra.md'],
  ['de projeto sem ondeRoda', 'en/projetos/ruim.md', projetoEn, 'ondeRoda'],
  ['em espanhol de um texto que não existe', 'es/posts/ruim.md', { ...traducao, traducaoDe: 'x' }, 'que não existe'],
])('não publica tradução %s e diz qual arquivo corrigir', { timeout: 60_000 }, (nome, arquivo, campos, motivo) => {
  gravar('posts/bom.md', completo);
  gravar('projetos/bom.md', { ...projeto, ondeRoda: 'Um servidor' });
  if (nome === 'repetida') gravar('en/posts/outra.md', traducao);
  const { status, saida } = construir(arquivo, campos);
  expect(status).toBe(1);
  expect(saida).toContain(arquivo);
  expect(saida).toContain(motivo);
});

test.each([
  ['sem pensadoEm', 'posts/ruim.md', semData, 'AAAA-MM-DD'],
  ['com data brasileira', 'posts/ruim.md', { ...completo, pensadoEm: '12/05/2026' }, 'AAAA-MM-DD'],
  ['com dia que não existe', 'posts/ruim.md', { ...completo, pensadoEm: '2026-02-31' }, 'AAAA-MM-DD'],
  ['com acento no nome do arquivo', 'posts/programação.md', completo, 'nome'],
  ['com campo desconhecido', 'posts/ruim.md', { ...completo, asunto: 'x' }, 'asunto'],
  ['sem nenhum assunto', 'posts/ruim.md', { ...completo, assuntos: '[]' }, 'assuntos'],
  ['sem tipo', 'posts/ruim.md', semTipo, 'tipo precisa ser artigo ou pensando-alto'],
  ['com tipo que não existe', 'posts/ruim.md', { ...completo, tipo: 'nota' }, 'tipo precisa ser artigo ou pensando-alto'],
  ['pensando alto com nível', 'posts/ruim.md', { ...solto, nivel: 'iniciante' }, 'nivel'],
  ['pensando alto revisto', 'posts/ruim.md', { ...solto, revistoEm: '2026-12-29' }, 'revistoEm'],
  ['sem nível', 'posts/ruim.md', semNivel, 'nivel'],
  ['com nível que não existe', 'posts/ruim.md', { ...completo, nivel: 'médio' }, 'nivel'],
  ['revisto antes de pensado', 'posts/ruim.md', { ...completo, revistoEm: '2026-01-01' }, 'revistoEm'],
  ['trocado por artigo inexistente', 'posts/ruim.md', { ...completo, substituidoPor: 'x' }, 'que não existe'],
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
