import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

/** Testes do servidor. Rodam no motor da Cloudflare, com um banco local novo. */
export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      remoteBindings: false,
      miniflare: {
        compatibilityDate: '2026-12-01',
        d1Databases: ['DB'],
        bindings: { MIGRACOES: await readD1Migrations('migracoes') },
      },
    })),
  ],
  test: { include: ['tests/servidor/**/*.test.ts'], setupFiles: ['tests/servidor/preparar.ts'] },
});
