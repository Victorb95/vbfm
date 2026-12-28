import { expect, test } from '@playwright/test';
import { entrarComo } from './contas';

test('entrar leva ao GitHub e lembra de onde a pessoa veio', async ({ page }) => {
  await page.goto('/entrar?volta=/posts/pedido%23comentarios');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entre para comentar ou curtir');
  await expect(page.getByRole('link', { name: 'Continuar com GitHub' })).toHaveAttribute(
    'href',
    '/api/entrar/github?volta=%2Fposts%2Fpedido%23comentarios',
  );
  // O login com Google ainda não foi cadastrado. Ver entrarCom em src/site.ts.
  await expect(page.getByRole('link', { name: 'Continuar com Google' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Voltar para o texto sem entrar' })).toHaveAttribute('href', '/posts/pedido#comentarios');
  await expect(page.getByRole('main')).toContainText('Recebo só o seu nome e a sua foto. Os dois aparecem no comentário, e nunca na curtida.');
  await expect(page.getByRole('link', { name: 'Como cuido dos seus dados' })).toHaveAttribute('href', '/privacidade');
  await expect(page.getByRole('alert')).toBeHidden();
});

test('entrar sem volta, ou com volta para outro site, leva ao início', async ({ page }) => {
  for (const endereco of ['/entrar', '/entrar?volta=https://outro.com']) {
    await page.goto(endereco);
    await expect(page.getByRole('link', { name: 'Continuar com GitHub' })).toHaveAttribute('href', '/api/entrar/github');
    await expect(page.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/');
  }
});

test('avisa quando a entrada não deu certo', async ({ page }) => {
  await page.goto('/entrar?erro=1');
  await expect(page.getByRole('alert')).toHaveText('Não consegui concluir a entrada. Tente de novo.');
});

test('conta sem login mostra o caminho para entrar', async ({ page }) => {
  await page.goto('/conta');
  await expect(page.getByRole('main').getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar?volta=/conta');
  await expect(page.getByRole('button', { name: 'Sair' })).toBeHidden();
});

test('sair encerra a sessão', async ({ page, context }, info) => {
  await entrarComo('sai', context, info);
  await page.goto('/conta');
  await expect(page.getByRole('main')).toContainText('Você entrou como Sol Sai');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('main').getByRole('link', { name: 'Entrar' })).toBeVisible();
});

test('apagar a conta pede confirmação, só com o teclado', async ({ page, context }, info) => {
  await entrarComo('apaga', context, info);
  await page.goto('/conta');
  const apagar = page.getByRole('button', { name: 'Apagar minha conta' });
  await apagar.focus();
  await page.keyboard.press('Enter');
  const pergunta = page.getByRole('dialog', { name: 'Apagar tudo?' });
  await expect(pergunta).toContainText('Seu nome, sua foto e todos os seus comentários e curtidas somem. Não dá para desfazer.');
  await expect(pergunta.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pergunta).toBeHidden();
  await expect(apagar).toBeFocused();

  await page.keyboard.press('Enter');
  await pergunta.getByRole('button', { name: 'Apagar' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/conta');
  await expect(page.getByRole('main').getByRole('link', { name: 'Entrar' })).toBeVisible();
});

test('quem foi banido vê o aviso e ainda pode apagar a conta', async ({ page, context }, info) => {
  await entrarComo('banida', context, info);
  await page.goto('/conta');
  await expect(page.getByRole('main')).toContainText('Sua conta não pode mais comentar nem curtir neste site.');
  await expect(page.getByRole('button', { name: 'Apagar minha conta' })).toBeVisible();
});

test('se o servidor falhar, a conta avisa', async ({ page }) => {
  await page.route('**/api/eu', (rota) => rota.abort());
  await page.goto('/conta');
  await expect(page.getByRole('alert')).toHaveText('Não consegui falar com o servidor. Tente de novo.');
});

test('a privacidade está no rodapé e explica como apagar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacidade' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Como cuido dos seus dados');
  await expect(page.getByRole('main').getByRole('link', { name: 'sua conta' })).toHaveAttribute('href', '/conta');
  await expect(page.getByRole('main')).toContainText('até 7 dias');
});
