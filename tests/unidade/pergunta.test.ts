import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, expect, test } from 'vitest';
import Pergunta from '../../src/componentes/Pergunta.astro';
import Rodape from '../../src/componentes/Rodape.astro';
import { site } from '../../src/site';

const emailReal = site.email;
afterEach(() => {
  site.email = emailReal;
});

async function pergunta() {
  const container = await AstroContainer.create();
  return container.renderToString(Pergunta, {
    props: { texto: 'E você?', assunto: 'Eu & você?', botao: 'Me conte como foi' },
  });
}

test('com e-mail, a pergunta tem um botão que leva o título no assunto', async () => {
  site.email = 'a@b.dev';
  const html = await pergunta();
  expect(html).toContain('E você?');
  expect(html).toContain('mailto:a@b.dev?subject=Eu%20%26%20voc%C3%AA%3F');
  expect(html).toContain('Me conte como foi');
});

test('sem e-mail, a pergunta aparece sem botão', async () => {
  site.email = undefined;
  const html = await pergunta();
  expect(html).toContain('E você?');
  expect(html).not.toContain('mailto:');
  expect(html).not.toContain('Me conte como foi');
});

test('os dois pontos ficam só no logo', async () => {
  expect(await pergunta()).not.toContain('pontos');
});

test('o rodapé leva ao e-mail, quando há um, e não convida a escrever', async () => {
  const container = await AstroContainer.create();
  const rodape = () => container.renderToString(Rodape);
  site.email = undefined;
  expect(await rodape()).not.toContain('mailto:');
  site.email = 'a@b.dev';
  expect(await rodape()).toContain('mailto:a@b.dev');
  expect(await rodape()).not.toContain('Pensa diferente?');
});
