// O botão nasce aqui, para não existir sem JavaScript.
for (const bloco of document.querySelectorAll<HTMLElement>('.vm-code')) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = 'Copiar';

  let volta: number | undefined;
  const avisar = (texto: string) => {
    botao.textContent = texto;
    clearTimeout(volta);
    volta = window.setTimeout(() => (botao.textContent = 'Copiar'), 2000);
  };

  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(bloco.querySelector('pre')!.textContent!);
      avisar('Copiado');
    } catch {
      avisar('Não copiou');
    }
  });
  bloco.querySelector('header')!.append(botao);
}
