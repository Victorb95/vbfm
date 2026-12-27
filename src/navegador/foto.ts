import type { Conta } from '../comentarios/tipos';

/** Mostra a foto ou, se não houver ou não carregar, a inicial do nome. */
export function preencherFoto(lugar: HTMLElement, { nome, foto }: Pick<Conta, 'nome' | 'foto'>) {
  lugar.textContent = [...nome][0].toUpperCase();
  if (!foto) return;
  const imagem = new Image();
  imagem.alt = '';
  imagem.referrerPolicy = 'no-referrer';
  imagem.addEventListener('load', () => lugar.replaceChildren(imagem));
  imagem.src = foto;
}
