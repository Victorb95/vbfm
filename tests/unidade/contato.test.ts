import { expect, test } from 'vitest';
import { enderecoDeEmail } from '../../src/conteudo/contato';

test('o assunto chega inteiro, com & e ?', () => {
  expect(enderecoDeEmail('a@b.dev', 'Eu & você?')).toBe('mailto:a@b.dev?subject=Eu%20%26%20voc%C3%AA%3F');
});
