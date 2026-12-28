import { pode } from '../comentarios/regras';
import { frasesDosComentarios } from '../idiomas/frases-dos-comentarios';
import { buscarAlvo, idiomaDoPedido, tituloDoArtigo } from './comentarios';
import { erro, json, naoEncontrei, semLogin, semPermissao } from './respostas';
import type { Contexto } from './rotas';

export async function listarCurtidas(contexto: Contexto): Promise<Response> {
  const { banco, conta, parametros } = contexto;
  const artigo = parametros.artigo!;
  if (!(await tituloDoArtigo(contexto, artigo))) return naoEncontrei();
  return json({ conta, curtidas: await banco.curtidasDoTexto(artigo, conta?.id ?? null) });
}

/** PUT curte e DELETE desfaz. Repetir não muda nada. */
export async function curtirTexto(contexto: Contexto): Promise<Response> {
  const { banco, conta, parametros, pedido } = contexto;
  if (!conta) return semLogin();
  if (!pode(conta.papel, 'curtir')) return contaBanida(pedido);
  const artigo = parametros.artigo!;
  if (!(await tituloDoArtigo(contexto, artigo))) return naoEncontrei();
  return json(await banco.curtirTexto(artigo, conta.id, pedido.method === 'PUT'));
}

export async function curtirComentario(contexto: Contexto): Promise<Response> {
  const { banco, parametros, pedido } = contexto;
  const alvo = await buscarAlvo(contexto);
  if (alvo instanceof Response) return alvo;
  const { conta } = alvo;
  if (!pode(conta.papel, 'curtir', alvo)) return conta.papel === 'banido' ? contaBanida(pedido) : semPermissao();
  return json(await banco.curtirComentario(parametros.id!, conta.id, pedido.method === 'PUT'));
}

const contaBanida = (pedido: Request) => erro(403, frasesDosComentarios(idiomaDoPedido(pedido)).contaBanida);
