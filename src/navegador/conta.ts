import type { Conta } from '../comentarios/tipos';
import { idiomaDaPagina } from '../idiomas/frases-do-navegador';
import { rota } from '../idiomas/rotas';
import { preencherFoto } from './foto';
import { mostrarNoTopo } from './topo';

const parte = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const [falhou, fora, dentro, confirmar] = [
  parte('falhou'),
  parte('fora'),
  parte('dentro'),
  parte<HTMLDialogElement>('confirmar'),
];

function mostrar(conta: Conta | null) {
  fora.hidden = conta !== null;
  dentro.hidden = conta === null;
  mostrarNoTopo(conta);
  if (conta) preencherFoto(parte('foto'), conta);
  parte('nome').textContent = conta?.nome ?? '';
  parte('banida').hidden = conta?.papel !== 'banido';
  parte('moderacao').hidden = conta?.papel !== 'dono';
}

/** Tenta falar com o servidor. Se não conseguir, avisa e deixa a página como está. */
async function tentar(caminho: string, metodo: string): Promise<Response | null> {
  falhou.hidden = true;
  const resposta = await fetch(caminho, { method: metodo }).catch(() => null);
  if (resposta?.ok) return resposta;
  falhou.hidden = false;
  return null;
}

parte('sair').addEventListener('click', async () => {
  if (await tentar('/api/sair', 'POST')) mostrar(null);
});

parte('apagar').addEventListener('click', () => {
  confirmar.returnValue = '';
  confirmar.showModal();
});
confirmar.addEventListener('close', async () => {
  if (confirmar.returnValue === 'apagar' && (await tentar('/api/eu', 'DELETE'))) location.assign(rota(idiomaDaPagina(), 'inicio'));
});

const resposta = await tentar('/api/eu', 'GET');
if (resposta) mostrar(((await resposta.json()) as { conta: Conta | null }).conta);
