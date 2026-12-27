import { frasesDoNavegador } from '../idiomas/frases-do-navegador';

const t = frasesDoNavegador();

// O botão nasce aqui, para não existir sem JavaScript.
for (const bloco of document.querySelectorAll<HTMLElement>('.vm-code')) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = t.copiar;

  const aviso = document.createElement('span');
  aviso.className = 'so-leitor';
  aviso.setAttribute('role', 'status');

  let volta: number | undefined;
  const avisar = (texto: string, paraLeitor: string) => {
    botao.textContent = texto;
    aviso.textContent = paraLeitor;
    clearTimeout(volta);
    volta = window.setTimeout(() => {
      botao.textContent = t.copiar;
      aviso.textContent = '';
    }, 2000);
  };

  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(bloco.querySelector('pre')!.textContent!);
      avisar(t.copiado, t.codigoCopiado);
    } catch {
      avisar(t.naoCopiou, t.naoFoiPossivelCopiar);
    }
  });
  bloco.querySelector('header')!.append(aviso, botao);
}
