export function json(corpo: unknown, status = 200): Response {
  return Response.json(corpo, { status });
}

export function erro(status: number, mensagem: string): Response {
  return json({ erro: mensagem }, status);
}

export function vazio(cabecalhos?: Record<string, string>): Response {
  return new Response(null, { status: 204, headers: cabecalhos });
}

export const naoEncontrei = () => erro(404, 'Não encontrei.');
export const semLogin = () => erro(401, 'Entre para continuar.');
export const semPermissao = () => erro(403, 'Você não pode fazer isso.');
