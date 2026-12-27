/** Só a branch main vai para o endereço oficial. Sem a variável, é um build local ou de teste. */
export function ehProducao(branch: string | undefined): boolean {
  return branch === 'main';
}
