import { useEffect, useRef } from 'react';

type Props = {
  titulo: string;
  texto: string;
  cancelar: string;
  botoes: { valor: string; nome: string }[];
  /** Recebe o valor do botão, ou vazio se a pessoa desistiu. */
  aoFechar(valor: string): void;
};

export function Dialogo({ titulo, texto, cancelar, botoes, aoFechar }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  useEffect(() => janela.current!.showModal(), []);
  return (
    <dialog className="vm-dialog" ref={janela} aria-labelledby="dialogo-titulo" onClose={() => aoFechar(janela.current!.returnValue)}>
      <h2 className="h2" id="dialogo-titulo">{titulo}</h2>
      <p>{texto}</p>
      <form method="dialog" className="empilhados">
        <button className="vm-button quiet" value="">{cancelar}</button>
        {botoes.map(({ valor, nome }) => (
          <button className="vm-button danger" value={valor} key={valor}>{nome}</button>
        ))}
      </form>
    </dialog>
  );
}
