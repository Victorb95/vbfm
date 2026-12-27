import { expect, test } from '@playwright/test';
import { entrarComo, nome } from './contas';

test('o dono desfaz um banimento só com o teclado', async ({ page, context }, info) => {
  const pessoa = nome('desfeita', info.project.name);
  await entrarComo('dono', context, info);
  await page.goto('/conta');
  await page.getByRole('link', { name: 'Contas banidas' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contas banidas');
  const linha = page.getByRole('listitem').filter({ hasText: pessoa });
  await expect(linha).toContainText('GitHub, em');

  await linha.getByRole('button', { name: `Desfazer o banimento de ${pessoa}` }).focus();
  await page.keyboard.press('Enter');
  await expect(linha).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText(`${pessoa} já pode comentar de novo.`);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('listitem').first()).toBeVisible();
  await expect(linha).toHaveCount(0);
});

test('quem não é o dono não vê nenhum dado', async ({ page, context }, info) => {
  await page.goto('/banidos');
  await expect(page.getByRole('main')).toContainText('Só eu vejo esta página.');
  await entrarComo('leitora', context, info);
  await page.goto('/banidos');
  await expect(page.getByRole('main')).toContainText('Só eu vejo esta página.');
  await expect(page.getByRole('main')).not.toContainText('Banida');
  await page.goto('/conta');
  await expect(page.getByRole('main')).toContainText('Você entrou como');
  await expect(page.getByRole('link', { name: 'Contas banidas' })).toBeHidden();
});

test('mostra conta apagada e lista vazia', async ({ page }) => {
  let banidos = [{ id: 'x', nome: null, provedor: 'google', banidoEm: '2027-01-01T12:00:00.000Z' }] as object[];
  await page.route('**/api/banidos', (rota) => rota.fulfill({ json: { banidos } }));
  await page.goto('/banidos');
  await expect(page.getByRole('listitem').filter({ hasText: 'Conta apagada' })).toContainText('Google, em 1 de janeiro de 2027');
  banidos = [];
  await page.reload();
  await expect(page.getByRole('main')).toContainText('Ninguém está banido.');
});

test('se o servidor falhar, a página avisa', async ({ page }) => {
  await page.route('**/api/banidos', (rota) => rota.abort());
  await page.goto('/banidos');
  await expect(page.getByRole('alert')).toHaveText('Não consegui falar com o servidor. Tente de novo.');
});
