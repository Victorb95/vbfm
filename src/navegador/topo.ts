import type { Conta } from '../comentarios/tipos';
import { frasesDoNavegador, idiomaDaPagina } from '../idiomas/frases-do-navegador';
import { rota } from '../idiomas/rotas';
import { preencherFoto } from './foto';


// Procura na hora de usar, porque os comentários também são desenhados fora do navegador, no build.
const achar = () => document.querySelector<HTMLAnchorElement>('#conta-no-topo');

const enderecoDaConta = () => rota(idiomaDaPagina(), 'conta');
const entrou = () => document.cookie.split('; ').includes('entrou=1');

/** Só pergunta ao servidor quem é a pessoa se este navegador já entrou. O cookie lido aqui não identifica ninguém. */
export async function conferirConta() {
  if (!achar() || !entrou()) return;
  // Não diz "Entrar" a quem já entrou, nem enquanto espera, nem se o servidor falhar.
  montar(enderecoDaConta(), frasesDoNavegador().suaConta);
  const resposta = await fetch('/api/eu').catch(() => null);
  if (resposta?.ok) mostrarNoTopo(((await resposta.json()) as { conta: Conta | null }).conta);
}

export function mostrarNoTopo(conta: Conta | null) {
  // Quem grava a marca é o servidor, na entrada. O Safari encurta a validade do que a página grava.
  if (!conta && entrou()) document.cookie = 'entrou=; Path=/; Max-Age=0; Secure; SameSite=Lax';
  if (!conta) return montar(achar()?.dataset.entrar ?? '/entrar', frasesDoNavegador().entrar);
  const foto = document.createElement('span');
  foto.className = 'foto';
  foto.setAttribute('aria-hidden', 'true');
  preencherFoto(foto, conta);
  const nome = document.createElement('span');
  nome.className = 'nome';
  nome.textContent = conta.nome.split(/\s/)[0];
  montar(enderecoDaConta(), foto, nome);
  achar()?.setAttribute('aria-label', `${frasesDoNavegador().suaConta}: ${conta.nome}`);
}

function montar(href: string, ...conteudo: (Node | string)[]) {
  const link = achar();
  if (!link) return;
  link.href = href;
  link.classList.toggle('dentro', href === enderecoDaConta());
  link.removeAttribute('aria-label');
  link.replaceChildren(...conteudo);
}
