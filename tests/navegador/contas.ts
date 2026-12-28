import { createHash } from 'node:crypto';
import type { BrowserContext, TestInfo } from '@playwright/test';

/**
 * Contas gravadas no banco local antes de o servidor abrir. O site não tem login de teste.
 * Cada teste que muda dados usa uma conta só dele, e cada largura de tela tem as suas.
 */
const pessoas = ['leitora', 'apaga', 'sai', 'banida', 'desfeita', 'escreve', 'responde', 'incomoda', 'provoca', 'demora', 'dono', 'apagaEmIngles', 'saiEmIngles', 'emIngles', 'nomeLongo', 'comentaEmTudo', 'curte'] as const;
const larguras = ['celular', 'computador'];

type Pessoa = (typeof pessoas)[number];

const nomes: Record<Pessoa, string> = {
  leitora: 'Lia Leitora',
  apaga: 'Ana Apaga',
  sai: 'Sol Sai',
  banida: 'Bruna Banida',
  desfeita: 'Duda Desfeita',
  escreve: 'Eva Escreve',
  responde: 'Rui Responde',
  incomoda: 'Ivo Incomoda',
  provoca: 'Pia Provoca',
  demora: 'Dora Demora',
  dono: 'Dono',
  apagaEmIngles: 'Eli Apaga',
  saiEmIngles: 'Teo Sai',
  emIngles: 'Kim Inglesa',
  nomeLongo: 'Maximilianoaugusto Longo',
  comentaEmTudo: 'Tito Tudo',
  curte: 'Caio Curte',
};
/** O nome leva a largura, porque os testes das duas dividem as mesmas listas. */
export const nome = (pessoa: Pessoa, largura: string) =>
  pessoa === 'dono' ? nomes.dono : `${nomes[pessoa]} ${largura}`;
const token = (pessoa: Pessoa, largura: string) => `teste-${pessoa}-${largura}`;
const resumo = (texto: string) => createHash('sha256').update(texto).digest('base64url');

/** O dono é uma conta só, com uma sessão em cada largura. */
const chave = (pessoa: Pessoa, largura: string) => (pessoa === 'dono' ? 'dono' : `${pessoa}-${largura}`);
const externo = (pessoa: Pessoa, largura: string) => (pessoa === 'dono' ? '83788097' : chave(pessoa, largura));

export function sqlDasContas(): string {
  return larguras
    .flatMap((largura) =>
      pessoas.flatMap((pessoa) => [
        `INSERT OR IGNORE INTO contas VALUES ('${chave(pessoa, largura)}', 'github', '${externo(pessoa, largura)}', '${nome(pessoa, largura)}', NULL, '2027-01-01T00:00:00.000Z');`,
        `INSERT INTO sessoes VALUES ('${resumo(token(pessoa, largura))}', '${chave(pessoa, largura)}', '2999-01-01T00:00:00.000Z');`,
        ...(pessoa === 'banida' || pessoa === 'desfeita'
          ? [`INSERT INTO banidos VALUES ('ban-${chave(pessoa, largura)}', 'github', '${externo(pessoa, largura)}', '2027-01-01T00:00:00.000Z');`]
          : []),
      ]),
    )
    .join('\n');
}

export async function entrarComo(pessoa: Pessoa, contexto: BrowserContext, info: TestInfo) {
  const comum = { url: info.project.use.baseURL!.replace('http:', 'https:'), secure: true, sameSite: 'Lax' } as const;
  await contexto.addCookies([
    { ...comum, name: '__Host-sessao', value: token(pessoa, info.project.name), httpOnly: true },
    { ...comum, name: 'entrou', value: '1' },
  ]);
}
