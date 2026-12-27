type Turnstile = {
  render(lugar: HTMLElement, opcoes: Record<string, unknown>): string;
  remove(id: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const ENDERECO = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let carregando: Promise<Turnstile> | null = null;

/** Baixa a verificação contra robôs. Só é chamada para quem começa a escrever, nunca para quem só lê. */
export function carregarRobo(): Promise<Turnstile> {
  carregando ??= new Promise<Turnstile>((pronto, falhou) => {
    const script = document.createElement('script');
    script.src = ENDERECO;
    script.onload = () => (window.turnstile ? pronto(window.turnstile) : falhou(new Error('Turnstile não abriu')));
    script.onerror = () => falhou(new Error('Turnstile não carregou'));
    document.head.append(script);
  }).catch((motivo) => {
    carregando = null;
    throw motivo;
  });
  return carregando;
}

/** Devolve uma ficha que vale para um envio. Se a Cloudflare tiver dúvida, a pergunta aparece no lugar indicado. */
export async function pedirFicha(lugar: HTMLElement, chave: string): Promise<string> {
  const turnstile = await carregarRobo();
  let id: string | undefined;
  try {
    return await new Promise<string>((pronto, falhou) => {
      const desistir = () => falhou(new Error('Sem confirmação'));
      id = turnstile.render(lugar, {
        sitekey: chave,
        appearance: 'interaction-only',
        theme: 'dark',
        language: 'pt-br',
        retry: 'never',
        callback: pronto,
        'error-callback': desistir,
        'timeout-callback': desistir,
        'unsupported-callback': desistir,
      });
    });
  } finally {
    if (id !== undefined) turnstile.remove(id);
  }
}
