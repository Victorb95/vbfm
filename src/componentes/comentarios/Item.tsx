import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { NaLista } from '../../comentarios/arvore';
import { pode } from '../../comentarios/regras';
import type { Comentario, Papel } from '../../comentarios/tipos';
import { frasesDosComentarios } from '../../idiomas/frases-dos-comentarios';
import { CODIGOS, type Idioma } from '../../idiomas/idioma';
import { Curtir } from './Curtir';
import { preencherFoto } from '../../navegador/foto';

type Props = NaLista & {
  papel: Papel;
  idioma: Idioma;
  /** Leva o visitante à página Entrar e o traz de volta a este comentário. */
  entrar: string;
  aoCurtir(): void;
  aoResponder(): void;
  aoDenunciar(): void;
  aoExcluir(): void;
  aoBanir(): void;
  /** O campo de resposta, quando aberto. */
  children?: ReactNode;
};

export function Item({ comentario, nivel, respondeA, papel, idioma, entrar, aoCurtir, aoResponder, aoDenunciar, aoExcluir, aoBanir, children }: Props) {
  const { id, autor, texto, criadoEm, meu, curtidas } = comentario;
  const t = frasesDosComentarios(idioma);
  const estilo = { '--nivel': nivel } as CSSProperties;
  if (!autor) {
    return (
      <article className="comentario" id={`c-${id}`} tabIndex={-1} style={estilo}>
        <p className="muted">{t.foiExcluido}</p>
      </article>
    );
  }
  const alvo = { meu, doDono: autor.dono };
  const acoes = [
    { nome: t.responder, de: t.responderA(autor.nome), classe: 'responder', vale: pode(papel, 'comentar'), fazer: aoResponder, id: `responder-${id}` },
    // O dono já pode excluir, então não precisa avisar a si mesmo.
    { nome: t.denunciar, de: t.denunciarDe(autor.nome), vale: papel !== 'dono' && pode(papel, 'denunciar', alvo), fazer: aoDenunciar },
    { nome: t.excluir, de: t.excluirDe(autor.nome), vale: pode(papel, 'excluir', alvo), fazer: aoExcluir },
    { nome: t.banir, de: t.banirQuem(autor.nome), classe: 'banir', vale: pode(papel, 'banir', alvo), fazer: aoBanir },
  ].filter(({ vale }) => vale);

  return (
    <article className="comentario" id={`c-${id}`} tabIndex={-1} style={estilo}>
      <Foto autor={autor} />
      <div className="corpo">
        <p className="meta">
          <span className="nome">{autor.nome}</span>
          {autor.dono && <span className="vm-tag autor">{t.autor}</span>}
          <time dateTime={criadoEm}>{new Intl.DateTimeFormat(CODIGOS[idioma], { dateStyle: 'long' }).format(new Date(criadoEm))}</time>
        </p>
        {respondeA && <p className="meta">{t.emRespostaA} {respondeA}</p>}
        <p className="escrito">{texto}</p>
        <div className="botoes">
          <Curtir
            curtidas={curtidas}
            idioma={idioma}
            oQue={t.comentarioDe(autor.nome)}
            aoCurtir={pode(papel, 'curtir', alvo) ? aoCurtir : undefined}
            entrar={papel === 'visitante' ? entrar : undefined}
          />
          {acoes.map(({ nome, de, classe, fazer, id: idDoBotao }) => (
            <button type="button" className={classe} id={idDoBotao} aria-label={de} onClick={fazer} key={nome}>{nome}</button>
          ))}
        </div>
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
