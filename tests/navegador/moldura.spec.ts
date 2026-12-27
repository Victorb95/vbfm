import { expect, test } from '@playwright/test';
import { paginas } from './paginas';

test('toda página cabe na largura da tela e não tem letra menor que 16 px', async ({ page }) => {
  const enderecos = paginas();
  expect(enderecos.length).toBeGreaterThan(1);
  for (const endereco of enderecos) {
    await page.goto(endereco);
    const medida = await page.evaluate(() => {
      const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const pequenas: string[] = [];
      while (textos.nextNode()) {
        const pai = textos.currentNode.parentElement!;
        const visivel = textos.currentNode.textContent!.trim() && pai.getClientRects().length;
        if (visivel && parseFloat(getComputedStyle(pai).fontSize) < 16) pequenas.push(textos.currentNode.textContent!);
      }
      return { largura: document.documentElement.scrollWidth, janela: window.innerWidth, pequenas };
    });
    expect(medida.largura, endereco).toBeLessThanOrEqual(medida.janela);
    expect(medida.pequenas, endereco).toEqual([]);
  }
});

test('palavras muito longas não alargam a página', async ({ page }) => {
  for (const endereco of paginas()) {
    await page.goto(endereco);
    const medida = await page.evaluate(() => {
      const alvos = 'main :is(h1, h2, h3, h2 a, h3 a, p, .vm-tag, .meta span, dd a), .filtros button';
      for (const el of document.querySelectorAll(alvos)) {
        if (!el.children.length) el.textContent = 'AbstractSingletonProxyFactoryBeanInternacionalizacao';
      }
      return { largura: document.documentElement.scrollWidth, janela: window.innerWidth };
    });
    expect(medida.largura, endereco).toBeLessThanOrEqual(medida.janela);
  }
});

test('endereço que não existe responde 404 e leva de volta ao início', async ({ page }) => {
  const resposta = await page.goto('/nao-existe');
  expect(resposta!.status()).toBe(404);
  await page.getByRole('main').getByRole('link', { name: 'Voltar para o início' }).click();
  await expect(page).toHaveURL('/');
});

test('o primeiro Tab leva ao atalho para o texto', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Pular para o texto' })).toBeFocused();
});

test('o menu mostra os quatro tipos, com área de toque de 44 px', async ({ page }) => {
  await page.goto('/');
  const links = page.getByRole('navigation', { name: 'Principal' }).getByRole('link');
  await expect(links).toHaveText(['Artigos', 'Notas', 'Projetos', 'Sobre']);
  for (const link of await links.all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('o endereço de teste pede para não ser indexado', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
});

test('as letras vêm do próprio site', async ({ page }) => {
  const externos: string[] = [];
  page.on('request', (pedido) => {
    if (!pedido.url().startsWith('http://localhost')) externos.push(pedido.url());
  });
  await page.goto('/');
  const carregadas = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family);
  });
  expect(carregadas.join()).toContain('Archivo Variable');
  expect(carregadas.join()).toContain('Figtree Variable');
  expect(externos).toEqual([]);
});

test('o que se toca tem pelo menos 44 px de altura, fora os links no meio do texto', async ({ page }) => {
  for (const endereco of paginas()) {
    await page.goto(endereco);
    const pequenos = await page.locator('a:visible, button:visible, input:visible').evaluateAll((els) =>
      els
        .filter((el) => !el.closest('.texto :is(p, li), .vm-alert, .pular'))
        .filter((el) => Math.round(el.getBoundingClientRect().height) < 44)
        .map((el) => `${el.outerHTML.slice(0, 80)} ${el.getBoundingClientRect().height}`),
    );
    expect(pequenos, endereco).toEqual([]);
  }
});
