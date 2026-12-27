import { CODIGOS } from '../../idiomas/idioma';
import { idiomaDaPagina } from '../../idiomas/frases-do-navegador';
import { comPrazo } from './prazo';

export type Resultado<T> = { ok: true; valor: T } | { ok: false; status: number; erro?: string };

/** Fala com o servidor sem nunca lançar erro. Sem resposta, o status é 0. */
export async function pedir<T = null>(metodo: string, caminho: string, corpo?: unknown): Promise<Resultado<T>> {
  try {
    const envio = fetch(caminho, {
      method: metodo,
      headers: { 'Accept-Language': CODIGOS[idiomaDaPagina()] },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const resposta = await comPrazo(envio, 30);
    if (resposta.ok) return { ok: true, valor: resposta.status === 204 ? (null as T) : await resposta.json() };
    // Só estas recusas têm um motivo que ajuda quem lê.
    const erro = [400, 403, 429].includes(resposta.status) ? ((await resposta.json()) as { erro?: string }).erro : undefined;
    return { ok: false, status: resposta.status, erro };
  } catch {
    return { ok: false, status: 0 };
  }
}
