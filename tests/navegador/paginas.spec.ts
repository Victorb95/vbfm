import { expect, test } from '@playwright/test';

test('o início mostra a frase, o artigo mais novo, as notas e os projetos', async ({ page }) => {
  await page.goto('/');
  const principal = page.getByRole('main');
  await expect(principal.getByRole('heading', { level: 1 })).toHaveText(
    /É assim que penso hoje\.\s*Até encontrar um jeito melhor\./,
  );
  await expect(principal.getByRole('heading', { level: 2 })).toHaveText([
    'Pedido & regras: quem cuida?',
    'Notas',
    'Projetos',
  ]);
  await expect(principal.getByRole('heading', { level: 3 })).toHaveText([
    'Ver logs do contêiner',
    'Nota solta',
    'Projeto exemplo',
    'Projeto simples',
  ]);
});

test('o destaque do início mostra o nível e o tempo de leitura', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ultimo .vm-leitura')).toContainText('Nível intermediário');
  await expect(page.locator('.ultimo .vm-leitura')).toContainText('1 min de leitura');
});

test('as notas têm lista com busca própria e uma página cada', async ({ page }) => {
  await page.goto('/notas');
  const notas = page.getByRole('main').getByRole('heading', { level: 2 });
  await expect(notas).toHaveText(['Ver logs do contêiner', 'Nota solta']);
  await page.getByRole('searchbox', { name: 'Buscar nas notas' }).fill('docker');
  await expect(notas).toHaveText(['Ver logs do contêiner']);
  await page.getByRole('searchbox').fill('pedido');
  await expect(page.getByText('Nenhuma nota com essas palavras. Tente um termo mais curto.')).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await notas.first().getByRole('link').click();
  await expect(page).toHaveURL('/notas/logs');
  await expect(page.getByText('Pensado em 20 de dezembro de 2026')).toBeVisible();
  await expect(page.getByText(/min de leitura|^Nível /)).toHaveCount(0);
  await expect(page.locator('.vm-code header')).toContainText('Terminal');
});

test('os projetos têm lista e página com ficha, imagem e pergunta', async ({ page }) => {
  await page.goto('/projetos');
  await page.getByRole('main').getByRole('link', { name: 'Projeto exemplo' }).click();
  await expect(page).toHaveURL('/projetos/exemplo');
  await expect(page.getByRole('link', { name: 'Abrir o projeto' })).toHaveAttribute('href', 'https://exemplo.vbfm.dev');
  await expect(page.locator('dt')).toHaveText(['Endereço', 'Onde roda', 'Código']);
  await expect(page.locator('dd').first()).toHaveText('exemplo.vbfm.dev');
  const imagem = page.getByRole('img', { name: 'Tela do projeto exemplo' });
  await expect(imagem).toBeVisible();
  expect(await imagem.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('Você teria resolvido de outro jeito?')).toBeVisible();
});

test('projeto sem endereço nem imagem não mostra campos vazios', async ({ page }) => {
  await page.goto('/projetos/simples');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projeto simples');
  await expect(page.locator('dt')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Abrir o projeto' })).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('img')).toHaveCount(0);
});

test('a página sobre apresenta o autor', async ({ page }) => {
  await page.goto('/sobre');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sou o Victor Machado');
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Sobre' })).toHaveAttribute('aria-current', 'page');
});

test('nenhum link interno leva a uma página que não existe', async ({ page, request }) => {
  for (const origem of ['/', '/artigos', '/notas', '/projetos', '/sobre', '/artigos/pedido']) {
    await page.goto(origem);
    const links = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    for (const link of new Set(links)) {
      expect((await request.get(link)).status(), `${origem} -> ${link}`).toBe(200);
    }
  }
});

test('dá para responder pelo artigo e pelo rodapé', async ({ page }) => {
  await page.goto('/artigos/pedido');
  await expect(page.getByRole('link', { name: 'Me conte como foi' })).toHaveAttribute(
    'href',
    'mailto:contato@vbfm.dev?subject=Pedido%20%26%20regras%3A%20quem%20cuida%3F',
  );
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Escrever para mim' })).toHaveAttribute('href', 'mailto:contato@vbfm.dev');
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Victorb95');
});
