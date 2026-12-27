import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';
import { moldura, tema } from './src/markdown/codigo.ts';
import { principio } from './src/markdown/principio.ts';

export default defineConfig({
  site: 'https://vbfm.dev',
  trailingSlash: 'never',
  build: { format: 'file' },
  markdown: {
    processor: satteri({ hastPlugins: [principio] }),
    shikiConfig: { theme: tema, transformers: [moldura] },
  },
});
