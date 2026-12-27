import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';
import { sqlDasContas } from './tests/navegador/contas';

const porta = 4399;
// Banco novo a cada execução. A variável faz os processos do Playwright usarem o mesmo.
const estado = (process.env.ESTADO_DOS_TESTES ??= mkdtempSync(join(tmpdir(), 'vbfm-banco-')));
const contas = join(estado, 'contas.sql');
writeFileSync(contas, sqlDasContas());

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
    command: [
      'npm run build:teste',
      `wrangler d1 migrations apply DB --local --persist-to ${estado}`,
      `wrangler d1 execute DB --local --persist-to ${estado} --file ${contas}`,
      `wrangler dev tests/navegador/servidor.ts --assets dist-teste --port ${porta} --persist-to ${estado} --var TURNSTILE_SECRET_KEY:teste`,
    ].join(' && '),
    url: `http://localhost:${porta}/404`,
    ignoreHTTPSErrors: true,
    timeout: 60_000,
  },
});
