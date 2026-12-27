import { readdirSync } from 'node:fs';

/** Endereço de cada página do site gerado para os testes. */
export function paginas(): string[] {
  return readdirSync('dist-teste', { recursive: true, encoding: 'utf8' })
    .filter((arquivo) => arquivo.endsWith('.html'))
    .map((arquivo) => `/${arquivo.replace(/\.html$/, '').replace(/^index$/, '')}`);
}
