const CONFERIR = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Pergunta à Cloudflare se a ficha que veio do formulário é de uma pessoa. Na dúvida, a resposta é não. */
export async function ehPessoa(ficha: unknown, segredo: string | undefined): Promise<boolean> {
  if (typeof ficha !== 'string' || !ficha || !segredo) return false;
  try {
    const resposta = await fetch(CONFERIR, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: segredo, response: ficha }),
    });
    const { success } = (await resposta.json()) as { success?: boolean };
    return success === true;
  } catch {
    console.error('A verificação contra robôs não respondeu');
    return false;
  }
}
