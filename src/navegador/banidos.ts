import type { Banido } from '../comentarios/tipos';

const parte = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const lista = parte('lista');
const modelo = parte<HTMLTemplateElement>('banido');
const provedores = { github: 'GitHub', google: 'Google' };
const formato = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });

function mostrar(banidos: Banido[]) {
  parte('ninguem').hidden = banidos.length > 0;
  lista.hidden = banidos.length === 0;
  lista.replaceChildren(...banidos.map(montar));
}

function montar(banido: Banido): Node {
  const item = modelo.content.cloneNode(true) as DocumentFragment;
  const nome = banido.nome ?? 'Conta apagada';
  item.querySelector('.nome')!.textContent = nome;
  item.querySelector('.meta')!.textContent = `${provedores[banido.provedor]}, em ${formato.format(new Date(banido.banidoEm))}`;
  const botao = item.querySelector('button')!;
  botao.setAttribute('aria-label', `Desfazer o banimento de ${nome}`);
  botao.addEventListener('click', async () => {
    if (!(await pedir(`/api/banidos/${banido.id}`, 'DELETE'))) return;
    await carregar();
    parte('feito').textContent = banido.nome ? `${nome} já pode comentar de novo.` : 'Banimento desfeito.';
    parte('titulo').focus();
  });
  return item;
}

/** Devolve nulo se o servidor falhou ou recusou. */
async function pedir(caminho: string, metodo: string): Promise<Response | null> {
  const resposta = await fetch(caminho, { method: metodo }).catch(() => null);
  const recusado = resposta?.status === 401 || resposta?.status === 403;
  parte('privada').hidden = !recusado;
  parte('falhou').hidden = recusado || resposta?.ok === true;
  return resposta?.ok ? resposta : null;
}

async function carregar() {
  const resposta = await pedir('/api/banidos', 'GET');
  if (resposta) mostrar(((await resposta.json()) as { banidos: Banido[] }).banidos);
}

await carregar();
