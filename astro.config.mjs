import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://vbfm.dev',
  trailingSlash: 'never',
  build: { format: 'file' },
});
