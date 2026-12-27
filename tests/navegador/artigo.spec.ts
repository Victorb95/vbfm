import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/artigos/pedido');
});

test('mostra título, assuntos, autor e a data certa', async ({ page }) => {
  const texto = page.getByRole('main');
  await expect(texto.getByRole('heading', { level: 1 })).toHaveText('Pedido & regras: quem cuida?');
  await expect(texto.locator('.vm-tag', { hasText: 'DDD' })).toBeVisible();
  await expect(texto.getByText('Victor Machado')).toBeVisible();
  await expect(texto.getByText('Pensado em 27 de dezembro de 2026')).toBeVisible();
  await expect(texto.getByText('Isso já atrapalhou você?')).toBeVisible();
});

test('mostra o nível e o tempo de leitura', async ({ page }) => {
  const texto = page.getByRole('main');
  await expect(texto.getByText('Nível intermediário')).toBeVisible();
  await expect(texto.getByText('1 min de leitura')).toBeVisible();
  // Intermediário: duas barras cheias e uma vazia.
  await expect(texto.locator('.vm-leitura rect:not(.vazia)')).toHaveCount(2);
  await expect(texto.locator('.vm-leitura rect.vazia')).toHaveCount(1);
});

test('o princípio aparece no ponto em que foi escrito', async ({ page }) => {
  const textos = await page.locator('.texto').innerText();
  const ordem = ['Antes do princípio.', 'O princípio por trás', 'Quem guarda o dado cuida da regra.', 'Depois do princípio.'];
  const posicoes = ordem.map((trecho) => textos.indexOf(trecho));
  expect(posicoes).not.toContain(-1);
  expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b));
  await expect(page.locator('.vm-principle')).toHaveCount(1);
  await expect(page.locator('blockquote')).toHaveText('Citação comum.');
});

test('copiar leva o código inteiro, sem o nome da linguagem', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const bloco = page.locator('.vm-code').first();
  await expect(bloco.locator('header')).toContainText('C#');
  await bloco.getByRole('button', { name: 'Copiar' }).click();
  await expect(bloco.getByRole('button', { name: 'Copiado' })).toBeVisible();
  await expect(bloco.getByRole('status')).toHaveText('Código copiado');
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiado).toMatch(/^public class Pedido \{ \} \/\/ comentário\nvar linha = "x{186}";$/);
});

test('sem JavaScript, o botão de copiar não aparece', async ({ browser, baseURL }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto(`${baseURL}/artigos/pedido`);
  await expect(page.locator('.vm-code').first()).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(0);
  await contexto.close();
});

test('a linha longa rola dentro do bloco, com o teclado também', async ({ page }) => {
  const pre = page.locator('.vm-code pre').first();
  expect(await pre.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(pre).toHaveAttribute('tabindex', '0');
});

test('linguagem desconhecida ou ausente mostra o texto do bloco', async ({ page }) => {
  await expect(page.getByText('bloco de linguagem desconhecida')).toBeVisible();
  await expect(page.getByText('bloco sem linguagem')).toBeVisible();
});

test('o índice aparece só no computador e leva à seção', async ({ page }, { project }) => {
  const indice = page.getByRole('navigation', { name: 'Neste texto' });
  if (project.name === 'celular') return expect(indice).toBeHidden();
  await expect(indice.getByRole('link')).toHaveText(['Primeira seção', 'Segunda seção com código']);
  await indice.getByRole('link', { name: 'Segunda seção' }).click();
  await expect(page.getByRole('heading', { name: 'Segunda seção' })).toBeInViewport();
});

test('artigo sem subtítulos não tem índice', async ({ page }) => {
  await page.goto('/artigos/sem-subtitulos');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Texto curto');
  await expect(page.getByText('Neste texto')).toHaveCount(0);
});

test('artigo substituído avisa e leva ao novo', async ({ page }) => {
  await page.goto('/artigos/antigo');
  await expect(page.getByText('Pensado em 5 de janeiro de 2026')).toBeVisible();
  await expect(page.getByText('Revisto em 10 de março de 2026')).toBeVisible();
  await expect(page.getByText('Mudei de ideia sobre isto.')).toBeVisible();
  await page.getByRole('link', { name: 'Pedido & regras: quem cuida?' }).click();
  await expect(page).toHaveURL('/artigos/pedido');
});

test('o princípio aceita a palavra sem acento e mantém o código', async ({ page }) => {
  await page.goto('/artigos/antigo');
  await expect(page.locator('.vm-principle').first()).toContainText('Vale também sem acento, com codigo.');
  await expect(page.locator('.vm-principle code')).toHaveText('codigo');
});

test('a linguagem escrita como "C#" também tem nome e cores', async ({ page }) => {
  await page.goto('/artigos/sem-subtitulos');
  await expect(page.locator('.vm-code header')).toContainText('C#');
  await expect(page.locator('.vm-code pre span', { hasText: /^public$/ })).toHaveCSS('color', 'rgb(196, 167, 231)');
});

test('o princípio aceita os dois-pontos fora do negrito', async ({ page }) => {
  await page.goto('/artigos/antigo');
  await expect(page.locator('.vm-principle p').last()).toHaveText('Os dois-pontos podem ficar fora do negrito.');
});

test('as notas de rodapé ficam em português e fora do índice', async ({ page }) => {
  await page.goto('/artigos/antigo');
  await expect(page.getByRole('heading', { name: 'Notas', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Voltar ao texto' })).toBeVisible();
  await expect(page.getByText(/footnote/i)).toHaveCount(0);
  await expect(page.getByText('Neste texto')).toHaveCount(0);
  await expect(page.getByRole('table')).toBeVisible();
});
