import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { Comentario, Conta, Curtidas } from '../../src/comentarios/tipos';
import { entrarComo } from './contas';

const eu: Conta = { id: 'eu', nome: 'Eu', foto: null, papel: 'leitor' };
const doTexto = (page: Page) => page.locator('#curtir');
const compartilhar = (page: Page) => doTexto(page).getByRole('button', { name: 'Compartilhar' });
const curtirTexto = (page: Page) => doTexto(page).getByRole('button', { name: 'Curtir este texto' });

/** Troca o banco por respostas prontas, para testar só a tela. */
async function pronto(page: Page, conta: Conta | null, curtidas: Curtidas, comentarios: Partial<Comentario>[] = []) {
  await page.route('**/api/artigos/*/curtidas', (rota) => rota.fulfill({ json: { conta, curtidas } }));
  await page.route('**/api/artigos/*/comentarios', (rota) =>
    rota.fulfill({
      json: {
        conta,
        comentarios: comentarios.map((dados, i) => ({
          id: `c${i}`,
          paiId: null,
          texto: `Texto ${i}.`,
          criadoEm: '2027-01-01T12:00:00.000Z',
          autor: { nome: 'Lia', foto: null, dono: false },
          meu: false,
          curtidas: { total: 0, minha: false },
          ...dados,
        })),
      },
    }),
  );
}

for (const endereco of ['/posts/solto', '/notas/solta', '/projetos/simples']) {
  test(`curtir e desfazer em ${endereco} fica gravado`, async ({ page, context }, info) => {
    await entrarComo('curte', context, info);
    await page.goto(`${endereco}#curtir`);
    await expect(curtirTexto(page)).toHaveAttribute('aria-pressed', 'false');
    const gravou = page.waitForResponse('**/curtida');
    await curtirTexto(page).click();
    await expect(curtirTexto(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(curtirTexto(page)).toHaveAccessibleName(/^Curtir este texto \d+ curtidas?$/);
    await gravou;
    await page.reload();
    await expect(curtirTexto(page)).toHaveAttribute('aria-pressed', 'true');
    const desfez = page.waitForResponse('**/curtida');
    await curtirTexto(page).click();
    await desfez;
    await page.reload();
    await expect(curtirTexto(page)).toHaveAttribute('aria-pressed', 'false');
  });
}

test('o visitante vê o total e volta ao mesmo lugar depois de entrar', async ({ page }) => {
  await pronto(page, null, { total: 12, minha: false }, [{ curtidas: { total: 1, minha: false } }]);
  await page.goto('/posts/pedido#curtir');
  const link = doTexto(page).getByRole('link', { name: 'Curtir este texto 12 curtidas' });
  await expect(link).toHaveAttribute('href', '/entrar?volta=%2Fposts%2Fpedido%23curtir');
  await page.locator('#comentarios').scrollIntoViewIfNeeded();
  await expect(page.getByRole('link', { name: 'Curtir comentário de Lia 1 curtida' })).toHaveAttribute(
    'href',
    '/entrar?volta=%2Fposts%2Fpedido%23c-c0',
  );
  await link.click();
  await page.getByRole('link', { name: 'Voltar para o texto sem entrar' }).click();
  await expect(page).toHaveURL('/posts/pedido#curtir');
  await expect(doTexto(page)).toBeInViewport();
});

test('no comentário dos outros curte; no próprio, só vê o total', async ({ page }) => {
  await pronto(page, eu, { total: 0, minha: false }, [{}, { meu: true, curtidas: { total: 2, minha: false } }, { meu: true }]);
  await page.route('**/api/comentarios/c0/curtida', (rota) => rota.fulfill({ json: { total: 5, minha: true } }));
  await page.goto('/posts/pedido#comentarios');
  const [deOutro, meu, meuSemCurtidas] = ['Texto 0.', 'Texto 1.', 'Texto 2.'].map((hasText) => page.getByRole('article').filter({ hasText }).last());
  const botao = deOutro.getByRole('button', { name: 'Curtir comentário de Lia' });
  await expect(botao).toHaveAccessibleName('Curtir comentário de Lia');
  await botao.click();
  await expect(botao).toHaveAccessibleName('Curtir comentário de Lia 5 curtidas');
  await expect(botao).toHaveAttribute('aria-pressed', 'true');
  await expect(meu).toContainText('2 curtidas');
  await expect(meu.getByRole('button', { name: 'Curtir' })).toHaveCount(0);
  await expect(meuSemCurtidas).not.toContainText('curtida');
});

test('conta banida só vê o total', async ({ page }) => {
  await pronto(page, { ...eu, papel: 'banido' }, { total: 4, minha: false });
  await page.goto('/posts/pedido#curtir');
  await expect(doTexto(page)).toContainText('4 curtidas');
  await expect(curtirTexto(page)).toHaveCount(0);
});

test('toque duplo vale por um, e a falha volta ao que era', async ({ page }) => {
  await pronto(page, eu, { total: 3, minha: false });
  let pedidos = 0;
  await page.route('**/api/artigos/*/curtida', async (rota) => {
    pedidos++;
    await new Promise((resolver) => setTimeout(resolver, 200));
    await rota.abort();
  });
  await page.goto('/posts/pedido#curtir');
  await curtirTexto(page).dblclick();
  await expect(doTexto(page).getByRole('status')).toHaveText('Não consegui fazer isso. Tente de novo.');
  await expect(curtirTexto(page)).toHaveAccessibleName('Curtir este texto 3 curtidas');
  await expect(curtirTexto(page)).toHaveAttribute('aria-pressed', 'false');
  expect(pedidos).toBe(1);
});

test('se a entrada venceu, mostra o caminho para entrar de novo', async ({ page }) => {
  await pronto(page, eu, { total: 0, minha: false });
  await page.goto('/posts/pedido#curtir');
  await curtirTexto(page).click();
  await expect(doTexto(page).getByRole('status')).toContainText('Sua entrada venceu. Entre de novo.');
  await expect(doTexto(page).getByRole('link', { name: 'Entrar de novo' })).toHaveAttribute('href', '/entrar?volta=%2Fposts%2Fpedido%23curtir');
});

test('com o servidor fora do ar, some o curtir e fica o compartilhar', async ({ page }) => {
  await page.route('**/api/**', (rota) => rota.fulfill({ status: 500, body: 'x' }));
  await page.goto('/posts/pedido#curtir');
  await expect(compartilhar(page)).toBeVisible();
  await expect(page.locator('#comentarios').getByRole('alert')).toBeVisible();
  await expect(doTexto(page).getByText('Curtir')).toHaveCount(0);
});

test('compartilhar abre o menu do aparelho, e fechar o menu não avisa nada', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.share = async (dados) => {
      document.body.dataset.compartilhou = JSON.stringify(dados);
      throw new DOMException('fechou', 'AbortError');
    };
  });
  await page.goto('/posts/pedido?x=1#curtir');
  await compartilhar(page).click();
  const dados = JSON.parse((await page.locator('body').getAttribute('data-compartilhou'))!);
  expect(dados).toEqual({ title: 'Pedido & regras: quem cuida?', url: new URL('/posts/pedido', page.url()).href });
  await expect(doTexto(page).getByRole('status')).toBeEmpty();
});

test('sem o menu do aparelho, compartilhar copia o link, ou avisa que não deu', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto('/en/posts/order#curtir');
  await doTexto(page).getByRole('button', { name: 'Share' }).click();
  await expect(doTexto(page).getByRole('status')).toHaveText('Link copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL('/en/posts/order', page.url()).href);

  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('não')) } }));
  await page.goto('/posts/pedido#curtir');
  await compartilhar(page).click();
  await expect(doTexto(page).getByRole('status')).toHaveText('Não consegui copiar. O link está na barra de endereço.');
});

test('os botões cabem em uma linha, têm tamanho de toque e são acessíveis', async ({ page }) => {
  await pronto(page, eu, { total: 128, minha: true }, [{ curtidas: { total: 3, minha: true } }]);
  await page.goto('/posts/pedido#curtir');
  await expect(curtirTexto(page)).toBeVisible();
  const [um, dois] = [(await curtirTexto(page).boundingBox())!, (await compartilhar(page).boundingBox())!];
  expect(um.y).toBe(dois.y);
  expect(Math.min(um.height, dois.height)).toBeGreaterThanOrEqual(44);
  await page.locator('#comentarios').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Curtir comentário de Lia 3 curtidas' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('#curtir').include('#comentarios').analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([]);
});
