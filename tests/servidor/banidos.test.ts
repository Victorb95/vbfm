import { describe, expect, test } from 'vitest';
import type { Banido } from '../../src/comentarios/tipos';
import { ana, banco, bia, dono, pedir } from './ajuda';

const cadu = { provedor: 'github', externo: '3', nome: 'Cadu', foto: null } as const;

const idDa = async (token: string) => (await banco.contaPorSessao(token))!.id;
async function escrever(token: string, paiId: string | null = null) {
  return (await banco.comentar({ artigo: 'pedido', contaId: await idDa(token), texto: 'oi', paiId }))!.id;
}
const banir = async (id: string, token?: string, corpo: unknown = { apagar: false }) =>
  (await pedir('POST', `/api/comentarios/${id}/banir`, { token, corpo })).status;
const listar = async (token?: string) => {
  const resposta = await pedir('GET', '/api/banidos', { token });
  return { status: resposta.status, corpo: (await resposta.json()) as { banidos?: Banido[] } };
};
const desfazer = async (id: string, token?: string) => (await pedir('DELETE', `/api/banidos/${id}`, { token })).status;

describe('banir', () => {
  test('só o dono bane, vê a lista e desfaz', async () => {
    const [a, b, c, d] = [await banco.entrar(ana), await banco.entrar(bia), await banco.entrar(cadu), await banco.entrar(dono)];
    const id = await escrever(a);
    await banco.banir(await idDa(c), { apagar: false });
    const [{ id: banimento }] = await banco.banidos();

    for (const [token, status] of [[undefined, 401], [b, 403], [c, 403]] as const) {
      expect(await banir(id, token)).toBe(status);
      const lista = await listar(token);
      expect(lista.status).toBe(status);
      expect(lista.corpo.banidos).toBeUndefined();
      expect(await desfazer(banimento, token)).toBe(status);
    }
    expect(await banco.banidos()).toHaveLength(1);

    expect(await banir(id, d)).toBe(204);
    expect((await listar(d)).corpo.banidos!.map(({ nome }) => nome).sort()).toEqual(['Ana', 'Cadu']);
  });

  test('mantém ou apaga os comentários, conforme o pedido', async () => {
    const [a, b, d] = [await banco.entrar(ana), await banco.entrar(bia), await banco.entrar(dono)];
    const [daAna, daBia] = [await escrever(a), await escrever(b)];
    expect(await banir(daAna, d, { apagar: false })).toBe(204);
    expect(await banco.listar('pedido', null)).toHaveLength(2);
    expect(await banir(daBia, d, { apagar: true })).toBe(204);
    expect((await banco.listar('pedido', null)).map(({ id }) => id)).toEqual([daAna]);
  });

  test('pedido sem a escolha não bane ninguém', async () => {
    const [a, d] = [await banco.entrar(ana), await banco.entrar(dono)];
    const id = await escrever(a);
    for (const corpo of [null, {}, { apagar: 'sim' }]) expect(await banir(id, d, corpo)).toBe(400);
    expect(await banco.banidos()).toEqual([]);
  });

  test('o dono não bane a si mesmo, e comentário que não existe responde 404', async () => {
    const d = await banco.entrar(dono);
    expect(await banir(await escrever(d), d)).toBe(403);
    expect(await banir('x', d)).toBe(404);
  });

  test('desfazer devolve o direito de comentar', async () => {
    const [a, d] = [await banco.entrar(ana), await banco.entrar(dono)];
    await banir(await escrever(a), d);
    expect((await banco.contaPorSessao(a))!.papel).toBe('banido');
    const [{ id }] = (await listar(d)).corpo.banidos!;
    expect(await desfazer(id, d)).toBe(204);
    expect((await banco.contaPorSessao(a))!.papel).toBe('leitor');
  });

  test('quem apagou a conta aparece sem nome', async () => {
    const [a, d] = [await banco.entrar(ana), await banco.entrar(dono)];
    await banir(await escrever(a), d);
    await banco.apagarConta(await idDa(a));
    expect((await listar(d)).corpo.banidos).toMatchObject([{ nome: null, provedor: 'github' }]);
  });
});
