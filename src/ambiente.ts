/** Só a branch main vai para o endereço oficial. Sem a variável, é um build local ou de teste. */
export function ehProducao(branch: string | undefined): boolean {
  return branch === 'main';
}

/** Os endereços de teste da Cloudflare não têm banco nem login. No computador, sem a variável, tem. */
export function temServidor(branch: string | undefined): boolean {
  return branch === undefined || ehProducao(branch);
}
