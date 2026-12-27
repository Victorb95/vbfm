import { expect, test } from '@playwright/test';

test('cada formato do ícone existe e está ligado à página', async ({ page }) => {
  for (const endereco of ['/', '/en']) {
    await page.goto(endereco);
    const icones = page.locator('link[rel="icon"], link[rel="apple-touch-icon"]');
    const links = await icones.evaluateAll((tags) => tags.map((tag) => tag.getAttribute('href')));
    expect(links).toEqual(['/favicon.ico', '/icone.svg', '/icone-180.png']);
    for (const link of links) {
      const resposta = await page.request.get(link!);
      expect(resposta.status(), link!).toBe(200);
      expect(resposta.headers()['content-type'], link!).toContain('image/');
    }
  }
});
