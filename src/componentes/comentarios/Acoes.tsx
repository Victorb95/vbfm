import { useEffect, useRef, useState } from 'react';
import { pode } from '../../comentarios/regras';
import type { Conta, Curtidas } from '../../comentarios/tipos';
import { frasesDosComentarios } from '../../idiomas/frases-dos-comentarios';
import type { Idioma } from '../../idiomas/idioma';
import { pedir } from './api';
import { Aviso } from './Aviso';
import { Curtir, mudarCurtida } from './Curtir';

type Props = {
  /** Vem de chaveDe(), a mesma nas duas línguas. */
  artigo: string;
  titulo: string;
  idioma: Idioma;
  /** Falso onde não há banco. Compartilhar funciona do mesmo jeito. */
  comCurtidas: boolean;
  enderecos: { entrar: string; artigo: string };
};
type Recado = { tipo: 'certo' | 'erro'; texto: string; entrar?: boolean };

/** Curtir e compartilhar, no fim de todo texto. */
export default function Acoes({ artigo, titulo, idioma, comCurtidas, enderecos }: Props) {
  const t = frasesDosComentarios(idioma);
  // Os botões nascem no navegador, para não existirem sem JavaScript.
  const [noNavegador, setNoNavegador] = useState(false);
  const [conta, setConta] = useState<Conta | null>(null);
  /** Nulas enquanto carregam ou se o servidor falhar: sem elas, o botão não aparece. */
  const [curtidas, setCurtidas] = useState<Curtidas | null>(null);
  const [recado, setRecado] = useState<Recado | null>(null);
  const mudando = useRef(false);

  useEffect(() => {
    setNoNavegador(true);
    if (!comCurtidas) return;
    void pedir<{ conta: Conta | null; curtidas: Curtidas }>('GET', `/api/artigos/${artigo}/curtidas`).then((resultado) => {
      if (!resultado.ok) return;
      setConta(resultado.valor.conta);
      setCurtidas(resultado.valor.curtidas);
    });
  }, []);

  async function curtir(atual: Curtidas) {
    if (mudando.current) return;
    mudando.current = true;
    setRecado(null);
    const resultado = await mudarCurtida(`/api/artigos/${artigo}/curtida`, atual, setCurtidas);
    mudando.current = false;
    if (resultado.ok) return;
    const venceu = resultado.status === 401;
    setRecado({ tipo: 'erro', texto: venceu ? t.entradaVenceu : (resultado.erro ?? t.naoConseguiu), entrar: venceu });
  }

  async function compartilhar() {
    setRecado(null);
    const url = location.origin + enderecos.artigo;
    if (navigator.share) {
      try {
        return await navigator.share({ title: titulo, url });
      } catch (motivo) {
        // Fechou o menu sem escolher.
        if (motivo instanceof DOMException && motivo.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setRecado({ tipo: 'certo', texto: t.linkCopiado });
    } catch {
      setRecado({ tipo: 'erro', texto: t.linkNaoCopiado });
    }
  }

  const entrar = `${enderecos.entrar}?volta=${encodeURIComponent(`${enderecos.artigo}#curtir`)}`;
  return (
    <div className="acoes-do-texto" id="curtir">
      <div className="acoes">
        {curtidas && (
          <Curtir
            curtidas={curtidas}
            idioma={idioma}
            oQue={t.esteTexto}
            classe="vm-button quiet"
            aoCurtir={conta && pode(conta.papel, 'curtir') ? () => void curtir(curtidas) : undefined}
            entrar={conta ? undefined : entrar}
          />
        )}
        {noNavegador && <button type="button" className="vm-button quiet" onClick={() => void compartilhar()}>{t.compartilhar}</button>}
      </div>
      <div role="status">
        {recado && (
          <Aviso tipo={recado.tipo}>
            {recado.texto} {recado.entrar && <a href={entrar}>{t.entrarDeNovo}</a>}
          </Aviso>
        )}
      </div>
    </div>
  );
}
