import { site } from './site';

/** Só a branch main vai para o endereço oficial. Sem a variável, é um build local ou de teste. */
export function ehProducao(branch: string | undefined): boolean {
  return branch === 'main';
}

/** Os endereços de teste da Cloudflare não têm banco nem login. No computador, sem a variável, tem. */
export function temServidor(branch: string | undefined): boolean {
  return branch === undefined || ehProducao(branch);
}

/** Do Turnstile, para testes: aceita sempre e funciona em qualquer endereço. */
const CHAVE_DE_TESTE = '1x00000000000000000000AA';

/** Chave pública da verificação contra robôs. Sem ela, a página não mostra os comentários. */
export function chaveDoRobo(branch: string | undefined): string | undefined {
  return ehProducao(branch) ? site.turnstile : temServidor(branch) ? CHAVE_DE_TESTE : undefined;
}
