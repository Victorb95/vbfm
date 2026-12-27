export function json(corpo: unknown, status = 200): Response {
  return Response.json(corpo, { status });
}

export function erro(status: number, mensagem: string): Response {
  return json({ erro: mensagem }, status);
}

export function vazio(cookies: string[] = []): Response {
  return new Response(null, { status: 204, headers: cookies.map((cookie): [string, string] => ['Set-Cookie', cookie]) });
}

export const naoEncontrei = () => erro(404, 'Não encontrei.');
export const semLogin = () => erro(401, 'Entre para continuar.');
export const semPermissao = () => erro(403, 'Você não pode fazer isso.');
