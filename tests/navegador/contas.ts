import { createHash } from 'node:crypto';
import type { BrowserContext, TestInfo } from '@playwright/test';

/**
 * Contas gravadas no banco local antes de o servidor abrir. O site não tem login de teste.
 * Cada teste que muda dados usa uma conta só dele, e cada largura de tela tem as suas.
 */
const pessoas = ['leitora', 'apaga', 'sai', 'banida', 'dono', 'apagaEmIngles', 'saiEmIngles'] as const;
const larguras = ['celular', 'computador'];

type Pessoa = (typeof pessoas)[number];

const nomes: Record<Pessoa, string> = { leitora: 'Lia Leitora', apaga: 'Ana Apaga', sai: 'Sol Sai', banida: 'Bruna Banida', dono: 'Dono', apagaEmIngles: 'Eva Apaga', saiEmIngles: 'Teo Sai' };
const token = (pessoa: Pessoa, largura: string) => `teste-${pessoa}-${largura}`;
const resumo = (texto: string) => createHash('sha256').update(texto).digest('base64url');

/** O dono é uma conta só, com uma sessão em cada largura. */
const chave = (pessoa: Pessoa, largura: string) => (pessoa === 'dono' ? 'dono' : `${pessoa}-${largura}`);
const externo = (pessoa: Pessoa, largura: string) => (pessoa === 'dono' ? '83788097' : chave(pessoa, largura));

export function sqlDasContas(): string {
  return larguras
    .flatMap((largura) =>
      pessoas.flatMap((pessoa) => [
        `INSERT OR IGNORE INTO contas VALUES ('${chave(pessoa, largura)}', 'github', '${externo(pessoa, largura)}', '${nomes[pessoa]}', NULL, '2027-01-01T00:00:00.000Z');`,
        `INSERT INTO sessoes VALUES ('${resumo(token(pessoa, largura))}', '${chave(pessoa, largura)}', '2999-01-01T00:00:00.000Z');`,
        ...(pessoa === 'banida'
          ? [`INSERT INTO banidos VALUES ('ban-${largura}', 'github', '${externo(pessoa, largura)}', '2027-01-01T00:00:00.000Z');`]
          : []),
      ]),
    )
    .join('\n');
}

export async function entrarComo(pessoa: Pessoa, contexto: BrowserContext, info: TestInfo) {
  await contexto.addCookies([
    {
      name: '__Host-sessao',
      value: token(pessoa, info.project.name),
      url: info.project.use.baseURL!.replace('http:', 'https:'),
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    },
  ]);
}
