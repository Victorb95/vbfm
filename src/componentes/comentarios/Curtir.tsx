import type { Curtidas } from '../../comentarios/tipos';
import { frasesDosComentarios } from '../../idiomas/frases-dos-comentarios';
import type { Idioma } from '../../idiomas/idioma';
import { pedir, type Resultado } from './api';

type Props = {
  curtidas: Curtidas;
  idioma: Idioma;
  /** O que se curte, para quem não vê a tela. */
  oQue: string;
  classe?: string;
  /** Quem pode curtir recebe um botão, e o visitante, um link para entrar. Os outros só veem o total. */
  aoCurtir?: () => void;
  entrar?: string;
};

export function Curtir({ curtidas: { total, minha }, idioma, oQue, classe = '', aoCurtir, entrar }: Props) {
  const t = frasesDosComentarios(idioma);
  const conteudo = (
    <>
      <svg className="vm-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.5C5 15.5 3 12 3 8.8A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9 2.2c0 3.2-2 6.7-9 11.7z" />
      </svg>
      {t.curtir} <span className="so-leitor">{oQue}</span>{' '}
      {total > 0 && <><span className="total">{total}</span> <span className="so-leitor">{t.curtidas(total)}</span></>}
    </>
  );
  if (aoCurtir) {
    return <button type="button" className={`vm-curtir ${classe}`} aria-pressed={minha} onClick={aoCurtir}>{conteudo}</button>;
  }
  if (entrar) return <a className={`vm-curtir ${classe}`} href={entrar}>{conteudo}</a>;
  return total > 0 ? <span className="vm-curtir so-total">{total} {t.curtidas(total)}</span> : null;
}

/** Mostra a mudança na hora. Se o servidor recusar, volta ao que era. */
export async function mudarCurtida(caminho: string, atual: Curtidas, mostrar: (curtidas: Curtidas) => void): Promise<Resultado<Curtidas>> {
  mostrar({ total: atual.total + (atual.minha ? -1 : 1), minha: !atual.minha });
  const resultado = await pedir<Curtidas>(atual.minha ? 'DELETE' : 'PUT', caminho);
  mostrar(resultado.ok ? resultado.valor : atual);
  return resultado;
}
