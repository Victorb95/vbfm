import { expect, test } from '@playwright/test';

test('o início junta posts, notas e projetos, do mais novo para o mais antigo', async ({ page }) => {
  await page.goto('/');
  const principal = page.getByRole('main');
  await expect(principal.getByRole('heading', { level: 1 })).toHaveText('Últimos textos');
  // Os dois textos mais antigos ficam de fora: são 6 no total.
  await expect(principal.getByRole('heading', { level: 2 })).toHaveText([
    'Pedido & regras: quem cuida?',
    'Ver logs do contêiner',
    'Nota solta',
    'Texto curto',
    'Projeto exemplo',
    'Projeto simples',
  ]);
  await expect(principal.locator('.vm-tipo')).toHaveText(['Artigo', 'Nota', 'Nota', 'Artigo', 'Projeto', 'Projeto']);
  await expect(principal.getByRole('link', { name: 'Ver logs do contêiner' })).toHaveAttribute('href', '/notas/logs');
  await expect(principal.getByRole('link', { name: 'Projeto exemplo' })).toHaveAttribute('href', '/projetos/exemplo');
});

test('o início em inglês mostra só o que foi traduzido', async ({ page }) => {
  await page.goto('/en');
  const principal = page.getByRole('main');
  await expect(principal.getByRole('heading', { level: 1 })).toHaveText('Latest writing');
  await expect(principal.getByRole('heading', { level: 2 })).toHaveText([
    'Order & rules: who takes care?',
    'See the logs of a container',
    'Example project',
    'Why I stopped',
    'What I used to think',
  ]);
});

test('o título do início existe só para leitores de tela', async ({ page }) => {
  for (const endereco of ['/', '/en']) {
    await page.goto(endereco);
    const principal = page.getByRole('main');
    await expect(principal.getByRole('heading', { level: 1 }), endereco).toHaveClass('so-leitor');
    await expect(principal.locator('.barra'), endereco).toHaveCount(0);
  }
});

test('a apresentação sai do início e continua na descrição para o Google', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).not.toContainText('Sou o Victor Machado');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Sou o Victor Machado/);
});

test('o destaque do início é o texto mais novo, com nível e tempo de leitura', async ({ page }) => {
  await page.goto('/');
  const destaque = page.locator('.destaque');
  await expect(destaque.getByRole('heading')).toHaveText('Pedido & regras: quem cuida?');
  await expect(destaque.locator('.vm-leitura')).toContainText('Nível intermediário');
  await expect(destaque.locator('.vm-leitura')).toContainText('1 min de leitura');
});

test('os endereços antigos de artigos levam aos posts', async ({ request }) => {
  for (const [antigo, novo] of [
    ['/artigos', '/posts'],
    ['/artigos/pedido', '/posts/pedido'],
    ['/en/articles', '/en/posts'],
    ['/en/articles/order', '/en/posts/order'],
  ]) {
    const resposta = await request.get(antigo, { maxRedirects: 0 });
    expect(resposta.status(), antigo).toBe(301);
    expect(resposta.headers().location, antigo).toBe(novo);
    expect((await request.get(antigo)).status(), antigo).toBe(200);
  }
});

test('pensando alto mostra o tipo e a pergunta padrão, sem nível nem tempo de leitura', async ({ page }) => {
  await page.goto('/posts/solto');
  await expect(page.locator('.vm-tipo')).toHaveText('Pensando alto');
  await expect(page.locator('.vm-leitura')).toHaveCount(0);
  await page.locator('#comentarios').scrollIntoViewIfNeeded();
  await expect(page.getByText('Pensa diferente? Me conta.')).toBeVisible();
  await page.goto('/en/posts/loose');
  await expect(page.locator('.vm-tipo')).toHaveText('Thinking out loud');
});

test('um texto leva aos que o citam', async ({ page }) => {
  await page.goto('/posts/pedido');
  const ligados = page.getByRole('navigation', { name: 'Continue por aqui' });
  await expect(ligados.locator('.vm-tipo')).toHaveText(['Projeto']);
  await ligados.getByRole('link', { name: 'Projeto exemplo' }).click();
  await expect(page).toHaveURL('/projetos/exemplo');
  await expect(ligados.getByRole('link')).toHaveText(['Ver logs do contêiner']);
  await page.goto('/en/posts/order');
  await expect(page.getByRole('navigation', { name: 'Keep reading' }).getByRole('link')).toHaveText(['Example project']);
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

test('a página sobre diz onde encontrar o autor, nas duas línguas', async ({ page }) => {
  for (const [endereco, email] of [['/sobre', 'E-mail'], ['/en/about', 'Email']]) {
    await page.goto(endereco);
    const link = (name: string) => page.getByRole('main').getByRole('link', { name, exact: true });
    await expect(link('LinkedIn'), endereco).toHaveAttribute('href', 'https://www.linkedin.com/in/vbfm');
    await expect(link('GitHub'), endereco).toHaveAttribute('href', 'https://github.com/Victorb95');
    await expect(link(email), endereco).toHaveAttribute('href', 'mailto:contato@vbfm.dev');
  }
});

// A Sobre cita textos reais do site, que não existem aqui. Quem confere os links dela é build.test.ts.
test('nenhum link interno leva a uma página que não existe', async ({ page, request }) => {
  for (const origem of ['/', '/posts', '/notas', '/projetos', '/posts/pedido', '/notas/logs', '/projetos/exemplo']) {
    await page.goto(origem);
    const links = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    for (const link of new Set(links)) {
      expect((await request.get(link)).status(), `${origem} -> ${link}`).toBe(200);
    }
  }
});

test('só os textos convidam a comentar', async ({ page }) => {
  for (const endereco of ['/', '/posts', '/notas', '/projetos', '/sobre', '/nao-existe']) {
    await page.goto(endereco);
    await expect(page.getByText('Pensa diferente?'), endereco).toHaveCount(0);
  }
});

test('o título que é link fica branco, sem nada depois dele', async ({ page }) => {
  for (const endereco of ['/', '/posts', '/notas', '/projetos']) {
    await page.goto(endereco);
    const link = page.getByRole('main').locator(':is(.h2, .h3) a').first();
    await expect(link, endereco).toHaveCSS('color', 'rgb(233, 235, 237)');
    const depois = await link.evaluate((a) => getComputedStyle(a, '::after').content);
    expect(depois, endereco).toBe('none');
  }
});

test('o tipo aparece com ícone no início, nas listas e nos textos', async ({ page }) => {
  for (const [endereco, nome] of [['/posts', 'Artigo'], ['/notas', 'Nota'], ['/projetos', 'Projeto'], ['/notas/logs', 'Nota'], ['/projetos/exemplo', 'Projeto'], ['/', 'Projeto']]) {
    await page.goto(endereco);
    const tipo = page.locator('.vm-tipo', { hasText: nome }).first();
    await expect(tipo, endereco).toBeVisible();
    await expect(tipo.locator('svg'), endereco).toHaveCount(1);
  }
});

test('dá para escrever pelo rodapé', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'E-mail' })).toHaveAttribute('href', 'mailto:contato@vbfm.dev');
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/Victorb95');
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/vbfm');
});
