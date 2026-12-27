import { expect, test } from 'vitest';
import { nomeDaLinguagem } from '../../src/markdown/codigo';

test.each([
  ['csharp', 'C#'],
  ['cs', 'C#'],
  ['CSharp', 'C#'],
  ['ts', 'TypeScript'],
  ['hcl', 'Terraform'],
  ['bash', 'Terminal'],
  ['plaintext', 'Texto'],
  ['inventada', 'inventada'],
])('mostra %s como %s', (lang, nome) => {
  expect(nomeDaLinguagem(lang)).toBe(nome);
});
