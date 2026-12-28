import { expect, test, type Page } from '@playwright/test';

const titulos = (page: Page) => page.getByRole('main').getByRole('heading', { level: 2 });
const TODOS = ['Pedido & regras: quem cuida?', 'Texto curto', 'Por que parei', 'O que eu pensava antes'];

test.beforeEach(async ({ page }) => {
  await page.goto('/posts');
});

test('mostra todos os posts, do mais novo para o mais antigo', async ({ page }) => {
  await expect(titulos(page)).toHaveText(TODOS);
  await titulos(page).first().getByRole('link').click();
  await expect(page).toHaveURL('/posts/pedido');
});

test('cada artigo da lista mostra o nível e o tempo de leitura', async ({ page }) => {
  await expect(page.locator('.linha .vm-leitura')).toContainText(['Nível intermediário', 'Nível iniciante', 'Nível avançado']);
  await expect(page.locator('.linha').getByText('1 min de leitura')).toHaveCount(3);
});

test('cada post da lista diz o seu tipo', async ({ page }) => {
  await expect(page.locator('.linha .vm-tipo')).toHaveText(['Artigo', 'Artigo', 'Pensando alto', 'Artigo']);
  await expect(page.locator('.linha').filter({ hasText: 'Por que parei' }).locator('.vm-leitura')).toHaveCount(0);
});

test('filtra por assunto e guarda a escolha no endereço', async ({ page }) => {
  await expect(page.getByRole('group').getByRole('button')).toHaveText(['Todos', 'Carreira', 'DDD', 'Modelagem']);
  await expect(page.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Modelagem' }).click();
  await expect(titulos(page)).toHaveText(TODOS.slice(0, 2));
  await expect(page).toHaveURL('/posts?assunto=modelagem');
  await page.reload();
  await expect(titulos(page)).toHaveText(TODOS.slice(0, 2));
  await expect(page.getByRole('button', { name: 'Modelagem' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Todos' }).click();
  await expect(page).toHaveURL('/posts');
  await expect(titulos(page)).toHaveText(TODOS);
});

test('assunto que não existe no endereço mostra todos', async ({ page }) => {
  await page.goto('/posts?assunto=nada');
  await expect(titulos(page)).toHaveText(TODOS);
  await expect(page.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true');
});

test('sem JavaScript, a lista aparece inteira e sem controles mortos', async ({ browser, baseURL }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.goto(`${baseURL}/posts`);
  await expect(titulos(page)).toHaveText(TODOS);
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);
  await contexto.close();
});

test('a busca não liga para maiúscula nem acento', async ({ page }) => {
  const busca = page.getByRole('searchbox', { name: 'Buscar nos textos' });
  await busca.fill('PEDIDO');
  await expect(titulos(page)).toHaveText([TODOS[0]]);
  await expect(page.getByRole('status')).toHaveText('1 texto encontrado');
  await busca.fill('programacao');
  await expect(titulos(page)).toHaveText([TODOS[1]]);
  await busca.fill('programação');
  await expect(titulos(page)).toHaveText([TODOS[1]]);
});

test('busca sem resultado avisa, e apagar devolve a lista', async ({ page }) => {
  const busca = page.getByRole('searchbox');
  await busca.fill('xyzxyz');
  await expect(page.getByText('Nada com essas palavras ainda. Tente um termo mais curto ou outro assunto.')).toBeVisible();
  await expect(titulos(page)).toHaveCount(0);
  await busca.fill('');
  await expect(titulos(page)).toHaveText(TODOS);
  await expect(page.getByText('Nada com essas palavras')).toHaveCount(0);
});

test('a busca de posts não traz notas', async ({ page }) => {
  await page.getByRole('searchbox').fill('docker');
  await expect(page.getByText('Nada com essas palavras ainda.')).toBeVisible();
});

test('se a busca não carrega, a lista continua e há um aviso', async ({ page }) => {
  await page.route('**/pagefind/**', (rota) => rota.abort());
  await page.getByRole('searchbox').fill('pedido');
  await expect(page.getByText('A busca não carregou. A lista completa continua aqui.')).toBeVisible();
  await expect(titulos(page)).toHaveText(TODOS);
  await page.getByRole('button', { name: 'Carreira' }).click();
  await expect(titulos(page)).toHaveText([TODOS[3]]);
  await expect(page.getByText('A busca não carregou.')).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await expect(page.getByText('A busca não carregou.')).toHaveCount(0);
});

test('resposta atrasada de uma busca antiga não troca a lista', async ({ page }) => {
  let soltar = () => {};
  const espera = new Promise<void>((resolve) => (soltar = resolve));
  let segurou = false;
  // O primeiro resultado buscado ("pedido") fica preso até a segunda busca terminar.
  await page.route('**/pagefind/fragment/**', async (rota) => {
    segurou = true;
    await espera;
    await rota.continue();
  });
  const busca = page.getByRole('searchbox');
  await busca.fill('pedido');
  await expect.poll(() => segurou).toBe(true);
  await busca.fill('xyzxyz');
  await expect(titulos(page)).toHaveCount(0);
  const fragmento = page.waitForResponse('**/pagefind/fragment/**');
  soltar();
  await fragmento;
  await page.waitForTimeout(300);
  await expect(titulos(page)).toHaveCount(0);
});

test('a busca também olha o resumo e os assuntos', async ({ page }) => {
  const busca = page.getByRole('searchbox');
  await busca.fill('antiga');
  await expect(titulos(page)).toHaveText([TODOS[3]]);
  await busca.fill('ddd');
  await expect(titulos(page)).toHaveText([TODOS[0]]);
});

test('a busca acha o plural pelo singular e o contrário', async ({ page }) => {
  const busca = page.getByRole('searchbox');
  for (const termo of ['função', 'padrões', 'nível', 'erros', 'imagem', 'funcao erros']) {
    await busca.fill('xyzxyz');
    await expect(titulos(page)).toHaveCount(0);
    await busca.fill(termo);
    await expect(titulos(page), termo).toHaveText([TODOS[1]]);
  }
});

test('voltar de um artigo mantém a busca', async ({ page }) => {
  await page.getByRole('searchbox').fill('pedido');
  await expect(titulos(page)).toHaveText([TODOS[0]]);
  await expect(page).toHaveURL('/posts?busca=pedido');
  await titulos(page).first().getByRole('link').click();
  await expect(page).toHaveURL('/posts/pedido');
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('pedido');
  await expect(titulos(page)).toHaveText([TODOS[0]]);
  await page.getByRole('searchbox').fill('');
  await expect(page).toHaveURL('/posts');
});
