import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { NaLista } from '../../comentarios/arvore';
import { pode } from '../../comentarios/regras';
import type { Comentario, Papel } from '../../comentarios/tipos';
import { preencherFoto } from '../../navegador/foto';

const formato = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });

type Props = NaLista & {
  papel: Papel;
  aoResponder(): void;
  aoDenunciar(): void;
  aoExcluir(): void;
  aoBanir(): void;
  /** O campo de resposta, quando aberto. */
  children?: ReactNode;
};

export function Item({ comentario, nivel, respondeA, papel, aoResponder, aoDenunciar, aoExcluir, aoBanir, children }: Props) {
  const { id, autor, texto, criadoEm, meu } = comentario;
  const estilo = { '--nivel': nivel } as CSSProperties;
  if (!autor) {
    return (
      <article className="comentario" id={`c-${id}`} tabIndex={-1} style={estilo}>
        <p className="muted">Este comentário foi excluído.</p>
      </article>
    );
  }
  const alvo = { meu, doDono: autor.dono };
  const acoes = [
    { nome: 'Responder', de: `Responder a ${autor.nome}`, vale: pode(papel, 'comentar'), fazer: aoResponder, id: `responder-${id}` },
    // O dono já pode excluir, então não precisa avisar a si mesmo.
    { nome: 'Denunciar', de: `Denunciar comentário de ${autor.nome}`, vale: papel !== 'dono' && pode(papel, 'denunciar', alvo), fazer: aoDenunciar },
    { nome: 'Excluir', de: `Excluir comentário de ${autor.nome}`, vale: pode(papel, 'excluir', alvo), fazer: aoExcluir },
    { nome: 'Banir', de: `Banir ${autor.nome}`, vale: pode(papel, 'banir', alvo), fazer: aoBanir },
  ].filter(({ vale }) => vale);

  return (
    <article className="comentario" id={`c-${id}`} tabIndex={-1} style={estilo}>
      <Foto autor={autor} />
      <div className="corpo">
        <p className="meta">
          <span className="nome">{autor.nome}</span>
          {autor.dono && <span className="vm-tag autor">autor</span>}
          <time dateTime={criadoEm}>{formato.format(new Date(criadoEm))}</time>
        </p>
        {respondeA && <p className="meta">em resposta a {respondeA}</p>}
        <p className="escrito">{texto}</p>
        {acoes.length > 0 && (
          <div className="botoes">
            {acoes.map(({ nome, de, fazer, id: idDoBotao }) => (
              <button type="button" className={nome.toLowerCase()} id={idDoBotao} aria-label={de} onClick={fazer} key={nome}>{nome}</button>
            ))}
          </div>
        )}
        {children}
      </div>
    </article>
  );
}

function Foto({ autor }: { autor: NonNullable<Comentario['autor']> }) {
  const lugar = useRef<HTMLSpanElement>(null);
  useEffect(() => preencherFoto(lugar.current!, autor), [autor.nome, autor.foto]);
  return <span className="foto" ref={lugar} aria-hidden="true" />;
}
