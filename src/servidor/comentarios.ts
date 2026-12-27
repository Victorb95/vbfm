import { MAXIMO_POR_HORA, passouDoLimite, pode, validarTexto } from '../comentarios/regras';
import type { Conta } from '../comentarios/tipos';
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
  if (!conta) return semLogin();
  if (!pode(conta.papel, 'comentar')) return contaBanida();

  const corpo = await lerCorpo(pedido);
  const validado = validarTexto(corpo.texto);
  if ('erro' in validado) return erro(400, validado.erro);

  const artigo = parametros.artigo!;
  const titulo = await tituloDoArtigo(contexto, artigo);
  if (!titulo) return naoEncontrei();
  if (passouDoLimite(conta.papel, await banco.contarNaUltimaHora(conta.id, 'comentar'))) {
    return erro(429, `Você já enviou ${MAXIMO_POR_HORA} comentários nesta hora. Tente de novo mais tarde.`);
  }
  if (!(await ehPessoa(corpo.robo, ambiente.TURNSTILE_SECRET_KEY))) {
    return erro(400, 'Não consegui confirmar que você não é um robô. Tente de novo.');
  }

  const paiId = corpo.paiId === undefined || corpo.paiId === null ? null : String(corpo.paiId);
  const novo = await banco.comentar({ artigo, contaId: conta.id, texto: validado.texto, paiId });
  // Sem comentário para responder, a única recusa possível é a conta ter sido banida durante o envio.
  if (!novo) return paiId ? erro(400, 'Não dá mais para responder a este comentário.') : contaBanida();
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
  const { ambiente, banco, depois, url } = contexto;
  const comentarioId = contexto.parametros.id!;
  const alvo = await buscarAlvo(contexto);
  if (alvo instanceof Response) return alvo;
  const { artigo, conta } = alvo;
  if (!pode(conta.papel, 'denunciar', alvo)) return conta.papel === 'banido' ? contaBanida() : semPermissao();
  if (passouDoLimite(conta.papel, await banco.contarNaUltimaHora(conta.id, 'denunciar'))) {
    return erro(429, `Você já fez ${MAXIMO_POR_HORA} denúncias nesta hora. Tente de novo mais tarde.`);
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

const contaBanida = () => erro(403, 'Sua conta não pode mais comentar neste site.');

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

/** O build grava em titulos.json todos os artigos publicados. */
async function tituloDoArtigo({ ambiente, url }: Contexto, artigo: string): Promise<string | null> {
  const resposta = await ambiente.ASSETS.fetch(new URL('/artigos/titulos.json', url));
  const titulos = (await resposta.json()) as Record<string, string>;
  return Object.hasOwn(titulos, artigo) ? titulos[artigo] : null;
}
