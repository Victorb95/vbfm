import { expect, test, type Page } from '@playwright/test';
import { entrarComo, nome } from './contas';

const topo = (page: Page) => page.getByRole('banner');

test('quem não entrou vê Entrar, sem nenhuma consulta ao servidor', async ({ page }) => {
  const consultas: string[] = [];
  page.on('request', (pedido) => {
    if (pedido.url().includes('/api/')) consultas.push(pedido.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(topo(page).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  expect(consultas).toEqual([]);
  await page.goto('/artigos/pedido');
  await expect(topo(page).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar?volta=%2Fartigos%2Fpedido');
});

test('quem entrou vê o próprio nome em qualquer página, e o caminho para a conta', async ({ page, context }, info) => {
  await entrarComo('leitora', context, info);
  const conta = topo(page).getByRole('link', { name: `Sua conta: ${nome('leitora', info.project.name)}` });
  for (const endereco of ['/', '/artigos', '/artigos/pedido', '/conta']) {
    await page.goto(endereco);
    await expect(conta).toContainText('Lia');
    await expect(conta).toHaveAttribute('href', '/conta');
    await expect(topo(page).getByRole('link', { name: 'Entrar' })).toHaveCount(0);
  }
  expect((await conta.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('se a sessão venceu, volta a mostrar Entrar e para de consultar', async ({ page, context }, info) => {
  await entrarComo('leitora', context, info);
  await context.clearCookies({ name: '__Host-sessao' });
  await page.goto('/');
  await expect(topo(page).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  expect((await context.cookies()).map(({ name }) => name)).not.toContain('entrou');
});

test('se o servidor falhar, o topo ainda leva à conta', async ({ page, context }, info) => {
  await entrarComo('leitora', context, info);
  await page.route('**/api/eu', (rota) => rota.abort());
  await page.goto('/');
  await expect(topo(page).getByRole('link', { name: 'Sua conta' })).toHaveAttribute('href', '/conta');
});

test('a página não regrava a marca de quem entrou, porque o Safari encurtaria a validade', async ({ page, context }, info) => {
  await entrarComo('leitora', context, info);
  await page.addInitScript(() => {
    const original = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
    (window as unknown as { gravados: string[] }).gravados = [];
    Object.defineProperty(document, 'cookie', {
      get: () => original.get!.call(document),
      set: (valor) => (window as unknown as { gravados: string[] }).gravados.push(valor),
    });
  });
  await page.goto('/conta');
  await expect(topo(page).getByRole('link', { name: /^Sua conta: / })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { gravados: string[] }).gravados)).toEqual([]);
});
