/** Desiste de esperar depois de um tempo, para a tela nunca ficar presa. */
export function comPrazo<T>(promessa: Promise<T>, segundos: number): Promise<T> {
  let relogio: ReturnType<typeof setTimeout>;
  const fim = new Promise<never>((_, falhou) => {
    relogio = setTimeout(() => falhou(new Error('Demorou demais')), segundos * 1000);
  });
  return Promise.race([promessa, fim]).finally(() => clearTimeout(relogio));
}
