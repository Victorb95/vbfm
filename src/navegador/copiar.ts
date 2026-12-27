// O botão nasce aqui, para não existir sem JavaScript.
for (const bloco of document.querySelectorAll<HTMLElement>('.vm-code')) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = 'Copiar';

  const aviso = document.createElement('span');
  aviso.className = 'so-leitor';
  aviso.setAttribute('role', 'status');

  let volta: number | undefined;
  const avisar = (texto: string, paraLeitor: string) => {
    botao.textContent = texto;
    aviso.textContent = paraLeitor;
    clearTimeout(volta);
    volta = window.setTimeout(() => {
      botao.textContent = 'Copiar';
      aviso.textContent = '';
    }, 2000);
  };

  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(bloco.querySelector('pre')!.textContent!);
      avisar('Copiado', 'Código copiado');
    } catch {
      avisar('Não copiou', 'Não foi possível copiar o código');
    }
  });
  bloco.querySelector('header')!.append(aviso, botao);
}
