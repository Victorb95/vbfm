import servidor from '../../src/servidor';

const CONFERIR = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const buscar = globalThis.fetch;

// O servidor de verdade, com a verificação contra robôs respondida aqui, para os testes não dependerem da internet.
globalThis.fetch = async (entrada, opcoes) => {
  const pedido = new Request(entrada, opcoes);
  if (pedido.url !== CONFERIR) return buscar(pedido);
  const { response } = (await pedido.json()) as { response: string };
  return Response.json({ success: response === 'ficha-de-teste' });
};

export default servidor;
