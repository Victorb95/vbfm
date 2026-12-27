import { satteri } from '@astrojs/markdown-satteri';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { apelidos, moldura, tema } from './src/markdown/codigo.ts';
import { ingles } from './src/markdown/ingles.ts';
import { principio } from './src/markdown/principio.ts';

// Pasta alternativa de textos, usada pelos testes. O cache vai junto, para não se misturar com o do site.
const { CONTEUDO } = process.env;

export default defineConfig({
  cacheDir: CONTEUDO ? `${CONTEUDO}/.cache` : undefined,
  site: 'https://vbfm.dev',
  integrations: [react()],
  trailingSlash: 'never',
  build: { format: 'file' },
  markdown: {
    processor: satteri({
      hastPlugins: [principio, ingles],
      features: { gfm: { footnotes: { label: 'Notas', backLabel: 'Voltar ao texto' } } },
    }),
    shikiConfig: { theme: tema, langAlias: apelidos, transformers: [moldura] },
  },
});
