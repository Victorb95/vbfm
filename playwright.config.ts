import { defineConfig } from '@playwright/test';

const porta = 4399;

export default defineConfig({
  testDir: 'tests/navegador',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  timeout: 10_000,
  expect: { timeout: 3_000 },
  use: {
    actionTimeout: 3_000,
    baseURL: `http://localhost:${porta}`,
    // Para usar um Chromium já instalado, em vez do que o Playwright baixa.
    launchOptions: { executablePath: process.env.CHROMIUM },
  },
  projects: [
    { name: 'celular', use: { viewport: { width: 360, height: 740 } } },
    { name: 'computador', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run build:teste && wrangler dev --assets dist-teste --port ${porta}`,
    url: `http://localhost:${porta}/404`,
    ignoreHTTPSErrors: true,
    timeout: 60_000,
  },
});
