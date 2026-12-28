import { expect, test } from '@playwright/test';

test('o RSS traz posts e notas, do mais novo para o mais antigo', async ({ request }) => {
  const resposta = await request.get('/rss.xml');
  expect(resposta.status()).toBe(200);
  const xml = await resposta.text();
  const itens = [...xml.matchAll(/<item>(.*?)<\/item>/gs)].map(([, item]) => item);
  expect(itens.map((item) => item.match(/<link>(.*?)<\/link>/)![1])).toEqual([
    'https://vbfm.dev/posts/pedido',
    'https://vbfm.dev/notas/logs',
    'https://vbfm.dev/notas/solta',
    'https://vbfm.dev/posts/sem-subtitulos',
    'https://vbfm.dev/posts/solto',
    'https://vbfm.dev/posts/antigo',
  ]);
  expect(itens[0]).toContain('<title>Pedido &amp; regras: quem cuida?</title>');
  expect(itens[0]).toContain('Resumo do artigo sobre pedido.');
  expect(xml).not.toContain('Primeiro parágrafo');
});

test('cada artigo tem os dados para ser compartilhado', async ({ page }) => {
  await page.goto('/posts/pedido');
  await expect(page).toHaveTitle('Pedido & regras: quem cuida? | Victor Machado');
  const conteudo = (seletor: string) => page.locator(seletor).getAttribute('content');
  expect(await conteudo('meta[name=description]')).toBe('Resumo do artigo sobre pedido.');
  expect(await conteudo('meta[property="og:title"]')).toBe('Pedido & regras: quem cuida?');
  expect(await conteudo('meta[property="og:description"]')).toBe('Resumo do artigo sobre pedido.');
  expect(await conteudo('meta[property="og:type"]')).toBe('article');
  expect(await conteudo('meta[property="og:url"]')).toBe('https://vbfm.dev/posts/pedido');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://vbfm.dev/posts/pedido');
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute('href', '/rss.xml');
});

test('a página de erro não se declara oficial', async ({ page }) => {
  await page.goto('/nao-existe');
  await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
});
