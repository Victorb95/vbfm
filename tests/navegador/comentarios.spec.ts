import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Comentario, Conta } from '../../src/comentarios/tipos';
import { entrarComo, nome } from './contas';

const ARTIGO = '/posts/pedido#comentarios';
const FALHOU = 'Não consegui enviar. Seu texto continua aqui; tente de novo.';

/** No lugar do Turnstile: entrega uma ficha logo que aparece. */
const ROBO = `window.turnstile = { render: (_, o) => { setTimeout(() => o.callback('ficha-de-teste')); return '1'; }, remove() {} };`;

const secao = (page: Page) => page.getByRole('region', { name: 'Comentários' });
const comentario = (page: Page, texto: string) =>
  secao(page).getByRole('article').filter({ hasText: texto });
const campo = (page: Page) => secao(page).getByRole('textbox', { name: 'Isso já atrapalhou você?' });
const enviar = (page: Page) => secao(page).getByRole('button', { name: 'Enviar comentário' });
/** Os testes dividem o mesmo banco, então cada um escreve um texto só dele. */
const unico = (texto: string, info: TestInfo) => `${texto} (${info.project.name})`;

test.beforeEach(({ context }) =>
  context.route('https://challenges.cloudflare.com/**', (rota) =>
    rota.fulfill({ contentType: 'text/javascript', body: ROBO }),
  ),
);

/** Troca o banco por comentários prontos, para testar só a tela. */
async function comentariosDe(page: Page, comentarios: Partial<Comentario>[], conta: Partial<Conta> | null = null) {
  await page.route('**/api/artigos/*/comentarios', (rota) =>
    rota.request().method() === 'GET'
      ? rota.fulfill({
          json: {
            conta: conta && { id: 'eu', nome: 'Eu', foto: null, papel: 'leitor', ...conta },
            comentarios: comentarios.map((dados, i) => ({
              id: `c${i}`,
              paiId: null,
              texto: `Texto ${i}`,
              criadoEm: '2027-01-01T12:00:00.000Z',
              autor: { nome: 'Outra pessoa', foto: null, dono: false },
              meu: false,
              curtidas: { total: 0, minha: false },
              ...dados,
            })),
          },
        })
      : rota.fallback(),
  );
}

test('duas pessoas debatem', async ({ page, context, browser }, info) => {
  const [ideia, resposta] = [unico('Discordo do pedido', info), unico('No meu caso funcionou', info)];
  await entrarComo('escreve', context, info);
  await page.goto(ARTIGO);
  await campo(page).fill(`${ideia}\n\nsegunda linha`);
  await enviar(page).click();
  await expect(secao(page).getByRole('status')).toHaveText('Comentário publicado.');
  await expect(comentario(page, ideia)).toBeFocused();
  await expect(comentario(page, ideia)).toContainText(nome('escreve', info.project.name));
  await expect(campo(page)).toHaveValue('');

  const outro = await browser.newContext({ ...info.project.use });
  await outro.route('https://challenges.cloudflare.com/**', (rota) => rota.fulfill({ contentType: 'text/javascript', body: ROBO }));
  await entrarComo('responde', outro, info);
  const pagina = await outro.newPage();
  await pagina.goto(ARTIGO);
  const alvo = comentario(pagina, ideia);
  await expect(alvo.getByText('segunda linha')).toHaveCSS('white-space', 'pre-wrap');
  await alvo.getByRole('button', { name: 'Responder' }).click();
  const texto = secao(pagina).getByRole('textbox', { name: 'Sua resposta' });
  await expect(texto).toBeFocused();
  await texto.fill(resposta);
  await secao(pagina).getByRole('button', { name: 'Enviar resposta' }).click();
  await expect(comentario(pagina, resposta)).toBeFocused();
  await expect(texto).toHaveCount(0);
  await expect(comentario(pagina, resposta)).toContainText(`em resposta a ${nome('escreve', info.project.name)}`);
  await outro.close();

  await page.reload();
  await expect(comentario(page, ideia)).toBeVisible();
  await expect(comentario(page, resposta)).toBeVisible();

  // A resposta também recebe resposta.
  const treplica = unico('Entendi o seu ponto', info);
  await comentario(page, resposta).getByRole('button', { name: 'Responder' }).click();
  await secao(page).getByRole('textbox', { name: 'Sua resposta' }).fill(treplica);
  await secao(page).getByRole('button', { name: 'Enviar resposta' }).click();
  await expect(comentario(page, treplica)).toContainText(`em resposta a ${nome('responde', info.project.name)}`);

  // Excluir o que tem resposta deixa o lugar, e as respostas dos outros continuam.
  await comentario(page, ideia).getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('dialog', { name: 'Excluir este comentário?' }).getByRole('button', { name: 'Excluir' }).click();
  await expect(comentario(page, ideia)).toHaveCount(0);
  await expect(secao(page).getByRole('status')).toHaveText('Comentário excluído.');
  await expect(comentario(page, 'Este comentário foi excluído.').first()).toBeVisible();
  await expect(comentario(page, resposta)).toBeVisible();
});

test('quem não entrou lê os comentários e encontra o caminho para entrar', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }]);
  await page.goto(ARTIGO);
  await expect(comentario(page, 'Oi')).toBeVisible();
  await expect(secao(page).getByRole('link', { name: 'Entrar para comentar' })).toHaveAttribute(
    'href',
    '/entrar?volta=%2Fposts%2Fpedido%23comentarios',
  );
  await expect(campo(page)).toHaveCount(0);
  await expect(secao(page).getByRole('button')).toHaveCount(0);
});

test('sem comentários, a página diz isso', async ({ page }) => {
  await comentariosDe(page, []);
  await page.goto(ARTIGO);
  await expect(secao(page)).toContainText('Ninguém comentou ainda.');
});

test('conta banida vê o aviso no lugar do campo', async ({ page, context }, info) => {
  await entrarComo('banida', context, info);
  await page.goto(ARTIGO);
  await expect(secao(page)).toContainText('Sua conta não pode mais comentar nem curtir neste site.');
  await expect(campo(page)).toHaveCount(0);
});

test('com o servidor fora do ar, o artigo continua completo', async ({ page }) => {
  let fora = true;
  await page.route('**/api/**', (rota) => (fora ? rota.fulfill({ status: 500, body: 'x' }) : rota.fallback()));
  await page.goto(ARTIGO);
  await expect(secao(page).getByRole('alert')).toContainText('Não consegui carregar os comentários. O texto continua completo.');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  fora = false;
  await secao(page).getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(secao(page).getByRole('link', { name: 'Entrar para comentar' })).toBeVisible();
});

test('texto vazio avisa junto do campo', async ({ page }) => {
  await comentariosDe(page, [], {});
  await page.goto(ARTIGO);
  await enviar(page).click();
  await expect(secao(page).getByRole('alert')).toHaveText('Escreva alguma coisa antes de enviar.');
  await expect(campo(page)).toBeFocused();
  await expect(campo(page)).toHaveAttribute('aria-invalid', 'true');
});

test('se o envio falhar, o texto continua no campo', async ({ page }) => {
  await comentariosDe(page, [], {});
  await page.route('**/api/artigos/*/comentarios', (rota) =>
    rota.request().method() === 'POST' ? rota.abort() : rota.fallback(),
  );
  await page.goto(ARTIGO);
  await campo(page).fill('Meu texto');
  await enviar(page).click();
  await expect(secao(page).getByRole('alert')).toHaveText(FALHOU);
  await expect(campo(page)).toHaveValue('Meu texto');
});

test('se a verificação contra robôs não carregar, avisa e guarda o texto', async ({ page }) => {
  await comentariosDe(page, [], {});
  await page.route('https://challenges.cloudflare.com/**', (rota) => rota.abort());
  await page.goto(ARTIGO);
  await campo(page).fill('Meu texto');
  await enviar(page).click();
  await expect(secao(page).getByRole('alert')).toHaveText('Não consegui confirmar que você não é um robô. Tente de novo.');
  await expect(campo(page)).toHaveValue('Meu texto');
});

test('a recusa do servidor aparece com o motivo', async ({ page }) => {
  await comentariosDe(page, [], {});
  await page.route('**/api/artigos/*/comentarios', (rota) =>
    rota.request().method() === 'POST' ? rota.fulfill({ status: 429, json: { erro: 'Espere um pouco.' } }) : rota.fallback(),
  );
  await page.goto(ARTIGO);
  await campo(page).fill('Meu texto');
  await enviar(page).click();
  await expect(secao(page).getByRole('alert')).toHaveText('Espere um pouco.');
});

test('se a sessão vencer, o texto sobrevive até entrar de novo', async ({ page, context }, info) => {
  await entrarComo('demora', context, info);
  await page.goto(ARTIGO);
  await campo(page).fill('Um texto longo');
  await context.clearCookies();
  await enviar(page).click();
  const aviso = secao(page).getByRole('alert');
  await expect(aviso).toContainText('Sua entrada venceu. Seu texto está guardado.');
  await aviso.getByRole('link', { name: 'Entrar de novo' }).click();
  await expect(page).toHaveURL(/\/entrar\?volta=/);
  await entrarComo('demora', context, info);
  await page.getByRole('link', { name: 'Voltar para o texto sem entrar' }).click();
  await expect(campo(page)).toHaveValue('Um texto longo');
});

test('a resposta que ficou guardada abre de novo', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }], {});
  await page.goto(ARTIGO);
  await comentario(page, 'Oi').getByRole('button', { name: 'Responder' }).click();
  const resposta = secao(page).getByRole('textbox', { name: 'Sua resposta' });
  await resposta.fill('Quase pronta');
  await page.reload();
  await expect(resposta).toHaveValue('Quase pronta');
  await secao(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(comentario(page, 'Oi').getByRole('button', { name: 'Responder' })).toBeFocused();
  await page.reload();
  await expect(comentario(page, 'Oi')).toBeVisible();
  await expect(resposta).toHaveCount(0);
});

test('dois toques seguidos publicam um comentário só', async ({ page }) => {
  let envios = 0;
  await comentariosDe(page, [], {});
  await page.route('**/api/artigos/*/comentarios', async (rota) => {
    if (rota.request().method() !== 'POST') return rota.fallback();
    envios++;
    await new Promise((pronto) => setTimeout(pronto, 200));
    await rota.fulfill({
      status: 201,
      json: { id: 'novo', paiId: null, texto: 'Uma vez', criadoEm: '2027-01-01T12:00:00.000Z', autor: { nome: 'Eu', foto: null, dono: false }, meu: true, curtidas: { total: 0, minha: false } },
    });
  });
  await page.goto(ARTIGO);
  await campo(page).fill('Uma vez');
  await enviar(page).dblclick();
  await expect(comentario(page, 'Uma vez')).toHaveCount(1);
  expect(envios).toBe(1);
});

test('palavra enorme não alarga a página, HTML é só texto e foto quebrada vira a inicial', async ({ page }) => {
  await page.route('https://foto.exemplo/**', (rota) => rota.abort());
  await comentariosDe(page, [
    { texto: 'a'.repeat(300) },
    { texto: '<img src=x onerror="document.title=1"> **oi**', autor: { nome: 'n'.repeat(120), foto: 'https://foto.exemplo/1', dono: false } },
    { texto: 'Do autor', autor: { nome: 'Victor Machado', foto: null, dono: true } },
  ]);
  await page.goto(ARTIGO);
  await expect(comentario(page, 'onerror')).toContainText('<img src=x onerror="document.title=1"> **oi**');
  await expect(comentario(page, 'onerror').locator('.foto')).toHaveText('N');
  await expect(comentario(page, 'onerror').getByRole('img')).toHaveCount(0);
  await expect(comentario(page, 'Do autor')).toContainText('autor');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('denunciar agradece e não esconde o comentário', async ({ page, context }, info) => {
  await entrarComo('escreve', context, info);
  await comentariosDe(page, [{ texto: 'Ruim' }, { texto: 'Meu', meu: true }], {});
  await page.route('**/api/comentarios/c0/denuncia', (rota) => rota.fulfill({ status: 204 }));
  await page.goto(ARTIGO);
  await expect(comentario(page, 'Meu').getByRole('button', { name: 'Denunciar' })).toHaveCount(0);
  await expect(comentario(page, 'Ruim').getByRole('button', { name: 'Banir' })).toHaveCount(0);
  await comentario(page, 'Ruim').getByRole('button', { name: 'Denunciar' }).click();
  await expect(secao(page).getByRole('status')).toHaveText('Obrigado. Vou ler esse comentário.');
  await expect(comentario(page, 'Ruim')).toBeVisible();
});

for (const { pessoa, botao, fica } of [
  { pessoa: 'incomoda', botao: 'Banir e manter os comentários', fica: true },
  { pessoa: 'provoca', botao: 'Banir e apagar os comentários', fica: false },
] as const) {
  test(`o dono bane só com o teclado: ${botao}`, async ({ page, context }, info) => {
    const texto = unico(`Vim só para atrapalhar, ${pessoa}`, info);
    await entrarComo(pessoa, context, info);
    await page.goto(ARTIGO);
    await campo(page).fill(texto);
    await enviar(page).click();
    await expect(comentario(page, texto)).toBeVisible();

    await context.clearCookies();
    await entrarComo('dono', context, info);
    await page.reload();
    const banir = comentario(page, texto).getByRole('button', { name: 'Banir' });
    await banir.focus();
    await page.keyboard.press('Enter');
    const janela = page.getByRole('dialog', { name: `Banir ${nome(pessoa, info.project.name)}?` });
    await expect(janela.getByRole('button', { name: 'Cancelar' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).toHaveCount(0);
    await expect(banir).toBeFocused();
    await page.keyboard.press('Enter');
    await janela.getByRole('button', { name: botao }).focus();
    await page.keyboard.press('Enter');
    await expect(secao(page).getByRole('status')).toHaveText('Conta banida.');
    await expect(comentario(page, texto)).toHaveCount(fica ? 1 : 0);
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);

    await context.clearCookies();
    await entrarComo(pessoa, context, info);
    await page.reload();
    await expect(secao(page)).toContainText('Sua conta não pode mais comentar nem curtir neste site.');
  });
}

test('o link do aviso por e-mail abre no comentário', async ({ page }) => {
  await comentariosDe(page, [...Array(12).fill({}), { id: 'alvo', texto: 'É este' }]);
  await page.goto('/posts/pedido#c-alvo');
  await expect(comentario(page, 'É este')).toBeFocused();
  await expect(comentario(page, 'É este')).toBeInViewport();
});

test('os comentários não têm problema de acessibilidade', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }, { texto: 'Olá', paiId: 'c0' }, { texto: null, autor: null }], { papel: 'dono' });
  await page.goto(ARTIGO);
  await comentario(page, 'Oi').getByRole('button', { name: 'Responder' }).click();
  await enviar(page).click();
  const { violations } = await new AxeBuilder({ page }).include('#comentarios').analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([]);
  for (const alvo of await secao(page).locator('button, a').all()) {
    expect((await alvo.boundingBox())!.height, await alvo.innerText()).toBeGreaterThanOrEqual(44);
  }
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('o artigo mostra o e-mail no lugar dos comentários', async ({ page }) => {
    await page.goto('/posts/pedido');
    await expect(page.locator('#comentarios').getByRole('link', { name: 'contato@vbfm.dev' })).toBeVisible();
    await expect(page.locator('#comentarios')).not.toContainText('Carregando');
  });
});

test('notas e projetos também recebem comentários, sem misturar as conversas', async ({ page, context }, info) => {
  await entrarComo('comentaEmTudo', context, info);
  const textos = { '/notas/logs': unico('Na nota', info), '/projetos/exemplo': unico('No projeto', info) };
  for (const [endereco, texto] of Object.entries(textos)) {
    await page.goto(`${endereco}#comentarios`);
    await secao(page).getByRole('textbox').fill(texto);
    await enviar(page).click();
    await expect(comentario(page, texto)).toBeFocused();
  }
  await page.goto('/notas/logs#comentarios');
  await expect(comentario(page, textos['/notas/logs'])).toBeVisible();
  await expect(comentario(page, textos['/projetos/exemplo'])).toHaveCount(0);
});

test('respostas em muitos níveis continuam legíveis e em ordem', async ({ page }) => {
  await comentariosDe(
    page,
    [...Array(15)].map((_, i) => ({ texto: `Nível ${i}.`, paiId: i ? `c${i - 1}` : null })),
    {},
  );
  await page.goto(ARTIGO);
  await expect(secao(page).getByRole('article')).toHaveCount(15);
  const fundo = comentario(page, 'Nível 14.');
  await expect(fundo.getByRole('button', { name: 'Responder' })).toBeVisible();
  expect((await fundo.locator('.escrito').boundingBox())!.width).toBeGreaterThan(200);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

const respostaNova = (page: Page) => secao(page).getByRole('textbox', { name: 'Sua resposta' });
const responder = (page: Page, texto: string) => comentario(page, texto).getByRole('button', { name: 'Responder' }).click();

test('se o comentário respondido sair, a resposta guardada vai para o campo principal', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }], {});
  await page.goto(ARTIGO);
  await campo(page).fill('Já tinha isto');
  await responder(page, 'Oi');
  await respostaNova(page).fill('Resposta longa');
  await comentariosDe(page, [{ texto: null, autor: null }, { texto: 'Outro', paiId: 'c0' }], {});
  await page.reload();
  await expect(campo(page)).toHaveValue('Já tinha isto\n\nResposta longa');
  await expect(secao(page).getByRole('status')).toContainText('O comentário que você ia responder foi excluído.');
  await page.reload();
  await expect(campo(page)).toHaveValue('Já tinha isto\n\nResposta longa');
});

test('o mesmo vale se ele sair enquanto a pessoa escreve', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }, { texto: 'Meu', meu: true }], {});
  await page.goto(ARTIGO);
  await responder(page, 'Oi');
  await respostaNova(page).fill('Resposta longa');
  await page.route('**/api/comentarios/c1', (rota) => rota.fulfill({ status: 204 }));
  await comentariosDe(page, [], {});
  await comentario(page, 'Meu').getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(campo(page)).toHaveValue('Resposta longa');
});

test('quem só volta para ler não perde o foco nem baixa a verificação', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }], {});
  await page.goto(ARTIGO);
  await responder(page, 'Oi');
  await expect(respostaNova(page)).toBeFocused();
  // Só a partir daqui conta: escrever baixa a verificação, voltar para ler não.
  const antes = page.waitForRequest(/challenges\.cloudflare\.com/);
  await respostaNova(page).fill('Quase');
  await antes;
  const baixados: string[] = [];
  page.on('request', (pedido) => {
    if (pedido.url().includes('challenges.cloudflare.com')) baixados.push(pedido.url());
  });
  await page.reload();
  await expect(respostaNova(page)).toHaveValue('Quase');
  await expect(respostaNova(page)).not.toBeFocused();
  await campo(page).focus();
  await page.waitForTimeout(200);
  expect(baixados).toEqual([]);
  await campo(page).pressSequentially('a');
  await expect.poll(() => baixados.length).toBe(1);
});

test('se a verificação não responder, o envio desiste e o texto fica', async ({ page }) => {
  await page.clock.install();
  await comentariosDe(page, [], {});
  await page.route('https://challenges.cloudflare.com/**', () => {});
  await page.goto(ARTIGO);
  await campo(page).fill('Meu texto');
  await enviar(page).click();
  await expect(secao(page).getByRole('button', { name: 'Enviando…' })).toBeVisible();
  await page.clock.fastForward(20_000);
  await expect(secao(page).getByRole('alert')).toContainText('Não consegui confirmar');
  await expect(campo(page)).toBeEditable();
  await expect(campo(page)).toHaveValue('Meu texto');
});

test('se o servidor não responder, o envio desiste e o texto fica', async ({ page }) => {
  await page.clock.install();
  await comentariosDe(page, [], {});
  const pedido = page.waitForRequest((r) => r.method() === 'POST');
  await page.route('**/api/artigos/*/comentarios', (rota) => (rota.request().method() === 'POST' ? undefined : rota.fallback()));
  await page.goto(ARTIGO);
  await campo(page).fill('Meu texto');
  await enviar(page).click();
  // A ficha de teste chega por setTimeout.
  await page.clock.runFor(100);
  await pedido;
  await page.clock.fastForward(40_000);
  await expect(secao(page).getByRole('alert')).toHaveText(FALHOU);
  await expect(campo(page)).toHaveValue('Meu texto');
});

test('dá para cancelar a resposta durante a verificação, e nada é publicado', async ({ page }) => {
  await trocarRobo(page, `window.turnstile = { render: (_, o) => { window.liberar = () => o.callback('ficha-de-teste'); return '1'; }, remove() {} };`);
  await comentariosDe(page, [{ texto: 'Oi' }], {});
  let envios = 0;
  page.on('request', (pedido) => void (pedido.method() === 'POST' && envios++));
  await page.goto(ARTIGO);
  await responder(page, 'Oi');
  await respostaNova(page).fill('Mudei de ideia');
  await secao(page).getByRole('button', { name: 'Enviar resposta' }).click();
  await page.waitForFunction('window.liberar');
  await secao(page).getByRole('button', { name: 'Cancelar' }).click();
  await expect(respostaNova(page)).toHaveCount(0);
  await page.evaluate('window.liberar()');
  await page.waitForTimeout(200);
  expect(envios).toBe(0);
});

const trocarRobo = (page: Page, robo: string) =>
  page.route('https://challenges.cloudflare.com/**', (rota) => rota.fulfill({ contentType: 'text/javascript', body: robo }));

test('se excluir der certo e a lista não voltar, a página diz que excluiu', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Meu', meu: true }], {});
  await page.goto(ARTIGO);
  await page.route('**/api/comentarios/c0', (rota) => rota.fulfill({ status: 204 }));
  await comentario(page, 'Meu').getByRole('button', { name: 'Excluir' }).click();
  await page.route('**/api/artigos/*/comentarios', (rota) => rota.abort());
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir' }).click();
  await expect(secao(page).getByRole('status')).toHaveText('Comentário excluído.');
});

test('o aviso sai da frente quando a pessoa abre uma resposta', async ({ page }) => {
  await comentariosDe(page, [{ texto: 'Oi' }], {});
  await page.route('**/api/comentarios/c0/denuncia', (rota) => rota.fulfill({ status: 204 }));
  await page.goto(ARTIGO);
  await comentario(page, 'Oi').getByRole('button', { name: 'Denunciar' }).click();
  await expect(secao(page).getByRole('status')).toContainText('Obrigado');
  await responder(page, 'Oi');
  await expect(secao(page).getByRole('status')).toBeEmpty();
});
