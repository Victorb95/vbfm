import { MAXIMO_POR_HORA, passouDoLimite, pode, validarTexto } from '../comentarios/regras';
import type { Conta } from '../comentarios/tipos';
import { frasesDosComentarios } from '../idiomas/frases-dos-comentarios';
import { IDIOMAS, type Idioma } from '../idiomas/idioma';
import { avisar } from './aviso';
import { erro, json, naoEncontrei, semLogin, semPermissao, vazio } from './respostas';
import { ehPessoa } from './robos';
import type { Contexto } from './rotas';

/** Cabe um comentário de 5.000 emojis com folga. */
const MAXIMO_DO_CORPO = 100_000;

export async function listar(contexto: Contexto): Promise<Response> {
  const { banco, conta, parametros } = contexto;
  const artigo = parametros.artigo!;
  if (!(await tituloDoArtigo(contexto, artigo))) return naoEncontrei();
  return json({ conta, comentarios: await banco.listar(artigo, conta?.id ?? null) });
}

export async function comentar(contexto: Contexto): Promise<Response> {
  const { ambiente, banco, conta, depois, parametros, pedido, url } = contexto;
  const idioma = idiomaDoPedido(pedido);
  const t = frasesDosComentarios(idioma);
  if (!conta) return semLogin();
  if (!pode(conta.papel, 'comentar')) return erro(403, t.contaBanida);

  const corpo = await lerCorpo(pedido);
  const validado = validarTexto(corpo.texto, idioma);
  if ('erro' in validado) return erro(400, validado.erro);

  const artigo = parametros.artigo!;
  const titulo = await tituloDoArtigo(contexto, artigo);
  if (!titulo) return naoEncontrei();
  if (passouDoLimite(conta.papel, await banco.contarNaUltimaHora(conta.id, 'comentar'))) {
    return erro(429, t.muitosComentarios(MAXIMO_POR_HORA));
  }
  if (!(await ehPessoa(corpo.robo, ambiente.TURNSTILE_SECRET_KEY))) {
    return erro(400, t.talvezRobo);
  }

  const paiId = corpo.paiId === undefined || corpo.paiId === null ? null : String(corpo.paiId);
  const novo = await banco.comentar({ artigo, contaId: conta.id, texto: validado.texto, paiId });
  // Sem comentário para responder, a única recusa possível é a conta ter sido banida durante o envio.
  if (!novo) return paiId ? erro(400, t.semQuemResponder) : erro(403, t.contaBanida);
  if (conta.papel !== 'dono') {
    depois(avisar(ambiente, { tipo: 'comentario', artigo, titulo, comentarioId: novo.id, origem: url.origin }));
  }
  return json(novo, 201);
}

export async function excluir(contexto: Contexto): Promise<Response> {
  const alvo = await buscarAlvo(contexto);
  if (alvo instanceof Response) return alvo;
  if (!pode(alvo.conta.papel, 'excluir', alvo)) return semPermissao();
  await contexto.banco.excluir(contexto.parametros.id!);
  return vazio();
}

export async function denunciar(contexto: Contexto): Promise<Response> {
  const { ambiente, banco, depois, pedido, url } = contexto;
  const t = frasesDosComentarios(idiomaDoPedido(pedido));
  const comentarioId = contexto.parametros.id!;
  const alvo = await buscarAlvo(contexto);
  if (alvo instanceof Response) return alvo;
  const { artigo, conta } = alvo;
  if (!pode(conta.papel, 'denunciar', alvo)) return conta.papel === 'banido' ? erro(403, t.contaBanida) : semPermissao();
  if (passouDoLimite(conta.papel, await banco.contarNaUltimaHora(conta.id, 'denunciar'))) {
    return erro(429, t.muitasDenuncias(MAXIMO_POR_HORA));
  }
  const nova = await banco.denunciar(comentarioId, conta.id);
  if (nova && conta.papel !== 'dono') {
    const titulo = (await tituloDoArtigo(contexto, artigo)) ?? artigo;
    depois(avisar(ambiente, { tipo: 'denuncia', artigo, titulo, comentarioId, origem: url.origin }));
  }
  return vazio();
}

/** Junta quem pede com o comentário pedido, ou devolve a resposta de recusa. */
export async function buscarAlvo({ banco, conta, parametros }: Contexto) {
  if (!conta) return semLogin();
  const alvo = await banco.buscar(parametros.id!, conta.id);
  return alvo ? { ...alvo, conta: conta as Conta } : naoEncontrei();
}

/** A tela pede as mensagens na língua da página, que pode não ser a do navegador. */
export const idiomaDoPedido = (pedido: Request): Idioma =>
  IDIOMAS.find((idioma) => pedido.headers.get('Accept-Language')?.startsWith(idioma)) ?? 'pt';

/** Corpo que não dá para ler é como um corpo sem nenhum campo. */
export async function lerCorpo(pedido: Request): Promise<Record<string, unknown>> {
  const texto = await pedido.text();
  if (texto.length > MAXIMO_DO_CORPO) return {};
  try {
    const corpo: unknown = JSON.parse(texto);
    return typeof corpo === 'object' && corpo !== null ? (corpo as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** O build grava em titulos.json todos os textos publicados. */
export async function tituloDoArtigo({ ambiente, url }: Contexto, artigo: string): Promise<string | null> {
  const resposta = await ambiente.ASSETS.fetch(new URL('/titulos.json', url));
  const titulos = (await resposta.json()) as Record<string, string>;
  return Object.hasOwn(titulos, artigo) ? titulos[artigo] : null;
}
