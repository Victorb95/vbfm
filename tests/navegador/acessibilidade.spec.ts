import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { paginas } from './paginas';

test('nenhuma página tem problema de acessibilidade', async ({ page }) => {
  test.setTimeout(60_000);
  for (const endereco of paginas()) {
    await page.goto(endereco);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const problemas = violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`);
    expect(problemas, endereco).toEqual([]);
  }
});

/** Aperta Tab até o foco chegar no elemento. */
async function tabAte(page: Page, nome: string) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const atual = await page.evaluate(() => {
      const foco = document.activeElement as HTMLElement;
      return { nome: foco.innerText || foco.id, contorno: getComputedStyle(foco).outlineStyle };
    });
    if (atual.nome.trim() === nome) {
      expect(atual.contorno, `foco visível em ${nome}`).toBe('solid');
      return;
    }
  }
  throw new Error(`O foco não chegou em "${nome}"`);
}

test('dá para ir do início ao artigo, filtrar e buscar só com o teclado', async ({ page }) => {
  await page.goto('/');
  await tabAte(page, 'Artigos');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/artigos');
  const titulos = page.getByRole('main').getByRole('heading', { level: 2 });

  await tabAte(page, 'Carreira');
  await page.keyboard.press('Space');
  await expect(titulos).toHaveText(['O que eu pensava antes']);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(titulos).toHaveCount(3);

  await page.keyboard.press('Shift+Tab');
  await page.keyboard.type('pedido');
  await expect(titulos).toHaveText(['Pedido & regras: quem cuida?']);
  await tabAte(page, 'Pedido & regras: quem cuida?');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/artigos/pedido');

  await tabAte(page, 'Copiar');
});
