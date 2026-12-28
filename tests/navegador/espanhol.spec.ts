import { expect, test, type Page } from '@playwright/test';

const lingua = (page: Page) => page.getByRole('banner').getByRole('navigation', { name: /^(Idioma|Language)$/ });
/** Abre o seletor e escolhe uma língua. */
async function trocarPara(page: Page, nome: string) {
  await lingua(page).locator('summary').click();
  await lingua(page).getByRole('link', { name: nome }).click();
}
const titulos = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 });

test('o botão vai de cada língua às outras duas', async ({ page }) => {
  await page.goto('/en/posts/order');
  await trocarPara(page, 'Español');
  await expect(page).toHaveURL('/es/posts/pedido');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(lingua(page).locator('summary')).toHaveText('ES');
  await expect(lingua(page).locator('[aria-current]')).toHaveText('Español');
  await trocarPara(page, 'Português');
  await expect(page).toHaveURL('/posts/pedido');
});

test('texto sem espanhol leva à lista e avisa', async ({ page }) => {
  await page.goto('/en/posts/loose');
  await trocarPara(page, 'Español');
  await expect(page).toHaveURL('/es/posts?untranslated=1');
  await expect(page.getByText('Este texto todavía no está en español.')).toBeVisible();
});

test('texto em português e espanhol, mas não em inglês, também avisa no inglês', async ({ page }) => {
  await page.goto('/es/posts/texto-corto');
  await trocarPara(page, 'English');
  await expect(page).toHaveURL('/en/posts?untranslated=1');
  await expect(page.getByText('This text isn’t available in English yet.')).toBeVisible();
});

test('o menu e os links das páginas em espanhol ficam em espanhol', async ({ page, request }) => {
  await page.goto('/es');
  await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link')).toHaveText(['Inicio', 'Posts', 'Notas', 'Proyectos', 'Sobre mí']);
  await expect(titulos(page)).toHaveText(['Pedido y reglas: ¿quién las cuida?', 'Ver los logs del contenedor', 'Texto corto', 'Proyecto de ejemplo', 'Lo que pensaba antes']);
  const vistos = new Set<string>();
  // A Sobre mí fica de fora: ela cita a Biblioteca, que não existe aqui. Quem confere é build.test.ts.
  for (const origem of ['/es', '/es/posts', '/es/notas', '/es/proyectos', '/es/privacidad', '/es/posts/pedido', '/es/proyectos/ejemplo']) {
    await page.goto(origem);
    const links = await page.locator('a[href^="/"]:not([hreflang])').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(links.filter((link) => !/^\/es(\/|$)/.test(link)), origem).toEqual([]);
    links.forEach((link) => vistos.add(link));
  }
  for (const link of vistos) expect((await request.get(link)).status(), link).toBe(200);
});

test('o artigo em espanhol avisa que está atrasado e que foi trocado', async ({ page }) => {
  await page.goto('/es/posts/antes');
  await expect(page.getByText('Pensado el 5 de enero de 2026')).toBeVisible();
  await expect(page.getByText('La versión en portugués es más reciente que esta traducción.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Leer en portugués' })).toHaveAttribute('href', '/posts/antigo');
  await page.getByRole('link', { name: 'Pedido y reglas: ¿quién las cuida?' }).click();
  await expect(page).toHaveURL('/es/posts/pedido');
});

test('as peças dentro do texto seguem o espanhol', async ({ page }) => {
  await page.goto('/es/posts/pedido');
  await expect(page.locator('.vm-principle')).toHaveText(/El principio detrás de esto\s*Quien guarda el dato cuida la regla\./);
  await expect(page.locator('blockquote')).toHaveText('Cita común.');
  await expect(page.getByRole('link', { name: 'Volver al texto' })).toBeVisible();
  await expect(page.locator('.vm-leitura')).toContainText('Nivel intermedio');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'es_LA');
  // Os comentários só carregam quando a página chega perto deles.
  await page.locator('#comentarios').scrollIntoViewIfNeeded();
  await expect(page.getByRole('region', { name: 'Comentarios' }).getByRole('link', { name: 'Entrar para comentar' })).toHaveAttribute(
    'href',
    '/es/entrar?volta=%2Fes%2Fposts%2Fpedido%23comentarios',
  );
});

test('a busca em espanhol acha plurais e não traz textos em outras línguas', async ({ page }) => {
  await page.goto('/es/posts');
  const busca = page.getByRole('searchbox', { name: 'Buscar en los textos' });
  for (const termo of ['funciones', 'errores']) {
    await busca.fill('xyzxyz');
    await expect(titulos(page)).toHaveCount(0);
    await busca.fill(termo);
    await expect(titulos(page), termo).toHaveText(['Pedido y reglas: ¿quién las cuida?']);
  }
  await busca.fill('paragraph');
  await expect(page.getByText('Todavía no hay nada con esas palabras.')).toBeVisible();
});

test('entrar em espanhol lembra o texto, também ao trocar de língua', async ({ page }) => {
  await page.goto('/es/entrar?volta=/es/proyectos/ejemplo%23comentarios');
  await expect(page.getByRole('link', { name: 'Continuar con GitHub' })).toHaveAttribute('href', '/api/entrar/github?volta=%2Fes%2Fproyectos%2Fejemplo%23comentarios');
  await expect(page.getByRole('link', { name: 'Volver al texto sin entrar' })).toHaveAttribute('href', '/es/proyectos/ejemplo#comentarios');
  await lingua(page).locator('summary').click();
  for (const nome of ['Português', 'English']) {
    await expect(lingua(page).getByRole('link', { name: nome })).toHaveAttribute('href', /\?volta=%2Fes%2Fproyectos%2Fejemplo%23comentarios$/);
  }
});

test('endereço em espanhol que não existe responde 404 em espanhol', async ({ page }) => {
  const resposta = await page.goto('/es/no-existe');
  expect(resposta!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No encontré esta página.');
});

test('o RSS em espanhol traz só os textos em espanhol', async ({ request }) => {
  const xml = await (await request.get('/es/rss.xml')).text();
  expect(xml).toContain('<language>es</language>');
  const links = [...xml.matchAll(/<item>.*?<link>(.*?)<\/link>/gs)].map(([, link]) => link);
  expect(links).toEqual(['pedido', '', 'texto-corto', 'antes'].map((id) => `https://vbfm.dev/es/${id ? `posts/${id}` : 'notas/registros'}`));
});
