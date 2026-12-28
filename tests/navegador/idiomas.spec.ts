import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarComo, nome } from './contas';

const lingua = (page: Page) => page.getByRole('banner').getByRole('navigation', { name: /^(Idioma|Language)$/ });
/** Abre o seletor e escolhe uma língua. */
async function trocarPara(page: Page, nome: string) {
  await lingua(page).locator('summary').click();
  await lingua(page).getByRole('link', { name: nome }).click();
}
const titulos = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 });
const SEM_TRADUCAO = 'This text isn’t available in English yet.';

test('o botão leva ao mesmo artigo na outra língua e traz de volta', async ({ page }) => {
  await page.goto('/posts/pedido');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await trocarPara(page, 'English');
  await expect(page).toHaveURL('/en/posts/order');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Order & rules: who takes care?');
  await trocarPara(page, 'Português');
  await expect(page).toHaveURL('/posts/pedido');
});

test('o botão funciona sem JavaScript', async ({ browser, baseURL }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto(`${baseURL}/posts/pedido`);
  await trocarPara(page, 'English');
  await expect(page).toHaveURL('/en/posts/order');
  await contexto.close();
});

for (const [original, lista] of [
  ['/posts/sem-subtitulos', '/en/posts'],
  ['/notas/solta', '/en/notes'],
  ['/projetos/simples', '/en/projects'],
]) {
  test(`${original}, sem tradução, leva à lista em inglês e avisa`, async ({ page }) => {
    await page.goto(original);
    await trocarPara(page, 'English');
    await expect(page).toHaveURL(`${lista}?untranslated=1`);
    await expect(page.getByText(SEM_TRADUCAO)).toBeVisible();
    await page.goto(lista);
    await expect(titulos(page).first()).toBeVisible();
    await expect(page.getByText(SEM_TRADUCAO)).toBeHidden();
  });
}

test('as páginas fixas têm par em cada língua', async ({ page }) => {
  for (const enderecos of [
    ['/', '/en', '/es'],
    ['/posts', '/en/posts', '/es/posts'],
    ['/notas', '/en/notes', '/es/notas'],
    ['/projetos', '/en/projects', '/es/proyectos'],
    ['/sobre', '/en/about', '/es/sobre-mi'],
    ['/privacidade', '/en/privacy', '/es/privacidad'],
    ['/entrar', '/en/sign-in', '/es/entrar'],
    ['/conta', '/en/account', '/es/cuenta'],
  ]) {
    for (const endereco of enderecos) {
      await page.goto(endereco);
      const links = await lingua(page).locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(links, endereco).toEqual(enderecos.filter((outro) => outro !== endereco));
    }
  }
});

test('as listas em inglês mostram só o que foi traduzido', async ({ page }) => {
  await page.goto('/en/posts');
  await expect(titulos(page)).toHaveText(['Order & rules: who takes care?', 'Why I stopped', 'What I used to think']);
  await expect(page.locator('.linha .vm-leitura')).toContainText(['Intermediate level', 'Advanced level']);
  await expect(page.locator('.linha').getByText('1 min read')).toHaveCount(2);
  await expect(page.getByRole('group').getByRole('button')).toHaveText(['All', 'Career', 'DDD', 'Modeling']);
  await page.goto('/en/notes');
  await expect(titulos(page)).toHaveText(['See the logs of a container']);
  await page.goto('/en/projects');
  await expect(titulos(page)).toHaveText(['Example project']);
});

test('o menu e os links das páginas em inglês ficam em inglês', async ({ page }) => {
  await page.goto('/en');
  const menu = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
  await expect(menu).toHaveText(['Home', 'Posts', 'Notes', 'Projects', 'About']);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Latest writing');
  for (const origem of ['/en', '/en/posts', '/en/notes', '/en/projects', '/en/about', '/en/posts/order', '/en/projects/example']) {
    await page.goto(origem);
    const links = await page.locator('a[href^="/"]:not([hreflang])').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(links.filter((link) => !/^\/en(\/|$)/.test(link)), origem).toEqual([]);
  }
});

// A About cita textos reais do site, que não existem aqui. Quem confere os links dela é build.test.ts.
test('nenhum link das páginas em inglês está quebrado', async ({ page, request }) => {
  const vistos = new Set<string>();
  for (const origem of ['/en', '/en/posts', '/en/notes', '/en/projects', '/en/posts/order', '/en/posts/old']) {
    await page.goto(origem);
    const links = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    links.forEach((link) => vistos.add(link));
  }
  for (const link of vistos) expect((await request.get(link)).status(), link).toBe(200);
});

test('o artigo em inglês avisa que está atrasado e que foi trocado', async ({ page }) => {
  await page.goto('/en/posts/old');
  await expect(page.getByText('Thought on January 5, 2026')).toBeVisible();
  await expect(page.getByText('Revised on March 10, 2026')).toBeVisible();
  await expect(page.getByText('The Portuguese version is newer than this translation.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Read it in Portuguese' })).toHaveAttribute('href', '/posts/antigo');
  await expect(page.getByText('I changed my mind about this.')).toBeVisible();
  await page.getByRole('link', { name: 'Order & rules: who takes care?' }).click();
  await expect(page).toHaveURL('/en/posts/order');
  await expect(page.getByText('The Portuguese version is newer')).toHaveCount(0);
});

test('o projeto em inglês usa os textos da tradução e os links do original', async ({ page }) => {
  await page.goto('/en/projects/example');
  await expect(page.getByRole('link', { name: 'Open the project' })).toHaveAttribute('href', 'https://exemplo.vbfm.dev');
  await expect(page.locator('dt')).toHaveText(['Address', 'Where it runs', 'Code']);
  await expect(page.locator('dd').nth(1)).toHaveText('Some server');
  await expect(page.getByRole('img', { name: 'Screen of the example project' })).toBeVisible();
});

test('endereço em inglês que não existe responde 404 em inglês', async ({ page }) => {
  const resposta = await page.goto('/en/nao-existe');
  expect(resposta!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I couldn’t find this page.');
  await page.getByRole('main').getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page).toHaveURL('/en');
});

test('o seletor mostra a língua atual, abre a lista e tem área de toque de 44 px', async ({ page }) => {
  await page.goto('/');
  const botao = lingua(page).locator('summary');
  await expect(botao).toHaveText('PT');
  await expect(lingua(page).getByRole('link')).toHaveCount(0);
  await botao.click();
  await expect(lingua(page).getByRole('listitem')).toHaveText(['Português', 'English', 'Español']);
  await expect(lingua(page).locator('[aria-current]')).toHaveText('Português');
  for (const alvo of [botao, ...(await lingua(page).getByRole('link').all())]) {
    const caixa = (await alvo.boundingBox())!;
    expect(caixa.height).toBeGreaterThanOrEqual(44);
    expect(caixa.width).toBeGreaterThanOrEqual(44);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  const { violations } = await new AxeBuilder({ page }).include('.lingua').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test('o seletor fecha com Esc, com um toque fora e quando o foco sai', async ({ page }) => {
  await page.goto('/');
  const botao = lingua(page).locator('summary');
  const opcao = lingua(page).getByRole('link', { name: 'Español' });
  await botao.focus();
  await page.keyboard.press('Enter');
  await expect(opcao).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(opcao).toBeHidden();
  await expect(botao).toBeFocused();
  await botao.click();
  await expect(opcao).toBeVisible();
  await page.mouse.click(5, 500);
  await expect(opcao).toBeHidden();
  await botao.click();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  await expect(opcao).toBeHidden();
});

test('o Google e quem compartilha recebem a língua certa', async ({ page }) => {
  await page.goto('/en/posts/order');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://vbfm.dev/en/posts/order');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
  await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute('href', '/en/rss.xml');
  for (const endereco of ['/en/posts/order', '/posts/pedido', '/es/posts/pedido']) {
    await page.goto(endereco);
    for (const [codigo, versao] of [['pt-BR', '/posts/pedido'], ['en', '/en/posts/order'], ['es', '/es/posts/pedido'], ['x-default', '/posts/pedido']]) {
      await expect(page.locator(`link[rel=alternate][hreflang="${codigo}"]`)).toHaveAttribute('href', `https://vbfm.dev${versao}`);
    }
  }
  await page.goto('/notas/solta');
  await expect(page.locator('link[hreflang]')).toHaveCount(0);
});

test('o RSS em inglês traz só os textos em inglês', async ({ request }) => {
  const xml = await (await request.get('/en/rss.xml')).text();
  expect(xml).toContain('<language>en</language>');
  const links = [...xml.matchAll(/<item>.*?<link>(.*?)<\/link>/gs)].map(([, link]) => link);
  expect(links).toEqual([
    'https://vbfm.dev/en/posts/order',
    'https://vbfm.dev/en/notes/container-logs',
    'https://vbfm.dev/en/posts/loose',
    'https://vbfm.dev/en/posts/old',
  ]);
});

test('as peças dentro do texto seguem a língua', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/en/posts/order');
  await expect(page.locator('.vm-principle')).toHaveText(/The principle behind it\s*Whoever keeps the data takes care of the rule\./);
  await expect(page.locator('blockquote')).toHaveText('Ordinary quote.');
  await expect(page.getByRole('heading', { name: 'Notes', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to text' })).toBeVisible();
  await expect(page.locator('.vm-code header').last()).toContainText('Text');
  const bloco = page.locator('.vm-code').first();
  await bloco.getByRole('button', { name: 'Copy' }).click();
  await expect(bloco.getByRole('button', { name: 'Copied' })).toBeVisible();
  await expect(bloco.getByRole('status')).toHaveText('Code copied');
  await expect(page.getByRole('link', { name: 'Sign in to comment' })).toBeVisible();
});

test('a busca em inglês acha plurais e não traz textos em português', async ({ page }) => {
  await page.goto('/en/posts');
  const busca = page.getByRole('searchbox', { name: 'Search the texts' });
  for (const termo of ['orders', 'queries']) {
    await busca.fill('xyzxyz');
    await expect(titulos(page)).toHaveCount(0);
    await busca.fill(termo);
    await expect(titulos(page), termo).toHaveText(['Order & rules: who takes care?']);
  }
  await expect(page.getByRole('status').filter({ hasText: 'found' })).toHaveText('1 text found');
  await busca.fill('an');
  await expect(page.getByRole('status').filter({ hasText: 'found' })).toHaveText('2 texts found');
  await busca.fill('programação');
  await expect(page.getByText('Nothing with those words yet. Try a shorter term or another topic.')).toBeVisible();
});

test('a busca em português não traz textos em inglês', async ({ page }) => {
  await page.goto('/posts');
  await page.getByRole('searchbox').fill('paragraph');
  await expect(page.getByText('Nada com essas palavras ainda.')).toBeVisible();
});

test('entrar em inglês lembra o artigo e, sem ele, volta ao início em inglês', async ({ page }) => {
  await page.goto('/en/sign-in?volta=/en/posts/order%23comentarios');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in to comment or like');
  await expect(page.getByRole('link', { name: 'Continue with GitHub' })).toHaveAttribute(
    'href',
    '/api/entrar/github?volta=%2Fen%2Fposts%2Forder%23comentarios',
  );
  await expect(page.getByRole('link', { name: 'Back to the text without signing in' })).toHaveAttribute(
    'href',
    '/en/posts/order#comentarios',
  );
  for (const endereco of ['/en/sign-in', '/en/sign-in?volta=https://outro.com']) {
    await page.goto(endereco);
    await expect(page.getByRole('link', { name: 'Continue with GitHub' })).toHaveAttribute('href', '/api/entrar/github?volta=%2Fen');
    await expect(page.getByRole('link', { name: 'Back to the home page' })).toHaveAttribute('href', '/en');
  }
  await page.goto('/en/sign-in?erro=1');
  await expect(page.getByRole('alert')).toHaveText('I couldn’t complete the sign-in. Please try again.');
});

test('trocar de língua em Entrar não perde o artigo', async ({ page }) => {
  await page.goto('/entrar?volta=/posts/pedido%23comentarios');
  await trocarPara(page, 'English');
  await expect(page).toHaveURL('/en/sign-in?volta=%2Fposts%2Fpedido%23comentarios');
  await expect(page.getByRole('link', { name: 'Back to the text without signing in' })).toHaveAttribute(
    'href',
    '/posts/pedido#comentarios',
  );
});

test('a conta em inglês sai e apaga, e volta ao início em inglês', async ({ page, context }, info) => {
  await entrarComo('saiEmIngles', context, info);
  await page.goto('/en/account');
  await expect(page.getByRole('main')).toContainText(`You are signed in as ${nome('saiEmIngles', info.project.name)}.`);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('main').getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/sign-in?volta=/en/account');

  await entrarComo('apagaEmIngles', context, info);
  await page.goto('/en/account');
  await page.getByRole('button', { name: 'Delete my account' }).click();
  const pergunta = page.getByRole('dialog', { name: 'Delete everything?' });
  await pergunta.getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL('/en');
});

test('a privacidade em inglês leva à conta em inglês', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How I take care of your data');
  await expect(page.getByRole('main').getByRole('link', { name: 'your account' })).toHaveAttribute('href', '/en/account');
  await expect(page.getByText('Updated on December 28, 2026.')).toBeVisible();
});

test('as duas versões do artigo mostram os mesmos comentários, cada uma na sua língua', async ({ page, context }, info) => {
  await context.route('https://challenges.cloudflare.com/**', (rota) =>
    rota.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = { render: (_, o) => { setTimeout(() => o.callback('ficha-de-teste')); return '1'; }, remove() {} };`,
    }),
  );
  await page.goto('/en/posts/order#comentarios');
  const secao = page.getByRole('region', { name: 'Comments' });
  await expect(secao.getByRole('link', { name: 'Sign in to comment' })).toHaveAttribute(
    'href',
    '/en/sign-in?volta=%2Fen%2Fposts%2Forder%23comentarios',
  );

  await entrarComo('emIngles', context, info);
  await page.reload();
  const texto = `From the English page (${info.project.name})`;
  await secao.getByRole('button', { name: 'Post comment' }).click();
  await expect(secao.getByRole('alert')).toHaveText('Write something before sending.');
  await secao.getByRole('textbox', { name: 'Has this ever got in your way?' }).fill(texto);
  await secao.getByRole('button', { name: 'Post comment' }).click();
  await expect(secao.getByRole('status')).toHaveText('Comment posted.');
  await expect(secao.getByRole('article').filter({ hasText: texto }).getByRole('button', { name: 'Reply' })).toBeVisible();
  await expect(secao.getByRole('link', { name: 'Your account' })).toHaveAttribute('href', '/en/account');

  await page.goto('/posts/pedido#comentarios');
  await expect(page.getByRole('region', { name: 'Comentários' }).getByRole('article').filter({ hasText: texto })).toBeVisible();
});

for (const [endereco, entrar, entrada, conta, daConta] of [
  ['/en/posts/order', 'Sign in', '/en/sign-in', /^Your account: Maximiliano/, '/en/account'],
  ['/es/posts/pedido', 'Entrar', '/es/entrar', /^Tu cuenta: Maximiliano/, '/es/cuenta'],
] as const) test(`o topo de ${endereco} cabe em uma linha e mostra a entrada e a conta na mesma língua`, async ({ page, context }, info) => {
  await page.goto(endereco);
  const topo = page.getByRole('banner');
  const mesmaLinha = async () => {
    const [logo, entrada] = [await topo.locator('a').first().boundingBox(), await topo.locator('#conta-no-topo').boundingBox()];
    const lingua = (await topo.locator('.lingua').boundingBox())!;
    expect(entrada!.x).toBeGreaterThanOrEqual(lingua.x + lingua.width);
    expect(Math.abs(logo!.y + logo!.height / 2 - (entrada!.y + entrada!.height / 2))).toBeLessThan(8);
  };
  await expect(topo.getByRole('link', { name: entrar })).toHaveAttribute('href', `${entrada}?volta=${encodeURIComponent(endereco)}`);
  await mesmaLinha();
  await entrarComo('nomeLongo', context, info);
  await page.reload();
  await expect(topo.getByRole('link', { name: conta })).toHaveAttribute('href', daConta);
  await mesmaLinha();
});
