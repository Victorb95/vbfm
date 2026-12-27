import { applyD1Migrations } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { beforeEach } from 'vitest';

const TABELAS = ['denuncias', 'envios', 'sessoes', 'banidos', 'comentarios', 'contas'];

await applyD1Migrations(env.DB, env.MIGRACOES);

beforeEach(async () => {
  await env.DB.prepare('DELETE FROM comentarios WHERE pai_id IS NOT NULL').run();
  await env.DB.batch(TABELAS.map((tabela) => env.DB.prepare(`DELETE FROM ${tabela}`)));
});
