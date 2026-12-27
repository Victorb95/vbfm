import { pode } from '../comentarios/regras';
import type { Conta } from '../comentarios/tipos';
import { buscarAlvo, lerCorpo } from './comentarios';
import { erro, json, semPermissao, vazio } from './respostas';
import type { Contexto } from './rotas';

/** Bane quem escreveu o comentário. */
export async function banir(contexto: Contexto): Promise<Response> {
  const alvo = await buscarAlvo(contexto);
  if (alvo instanceof Response) return alvo;
  if (!pode(alvo.conta.papel, 'banir', alvo)) return semPermissao();
  const { apagar } = await lerCorpo(contexto.pedido);
  if (typeof apagar !== 'boolean') return erro(400, 'Escolha se os comentários ficam ou saem.');
  await contexto.banco.banir(alvo.contaId, { apagar });
  return vazio();
}

export async function listarBanidos({ banco }: Contexto & { conta: Conta }): Promise<Response> {
  return json({ banidos: await banco.banidos() });
}

export async function desbanir({ banco, parametros }: Contexto & { conta: Conta }): Promise<Response> {
  await banco.desbanir(parametros.id!);
  return vazio();
}
