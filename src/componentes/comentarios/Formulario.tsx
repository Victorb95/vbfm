import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { validarTexto } from '../../comentarios/regras';
import type { Comentario } from '../../comentarios/tipos';
import { pedir } from './api';
import { Aviso } from './Aviso';
import { guardarRascunho, lerRascunho } from './rascunho';
import { carregarRobo, pedirFicha } from './robo';

type Props = {
  artigo: string;
  paiId: string | null;
  chave: string;
  rotulo: string;
  botao: string;
  nome: string;
  entrar: string;
  /** Leva o foco ao campo ao abrir. Só quando a pessoa pediu para responder. */
  focar?: boolean;
  aoPublicar(novo: Comentario): void;
  /** Só a resposta pode ser cancelada. */
  aoCancelar?(): void;
};

type Problema = { onde: 'campo' | 'envio'; texto: string } | { onde: 'sessao' };

export function Formulario({ artigo, paiId, chave, rotulo, botao, nome, entrar, focar = false, aoPublicar, aoCancelar }: Props) {
  const [texto, setTexto] = useState(() => lerRascunho(artigo, paiId));
  const [problema, setProblema] = useState<Problema | null>(null);
  const [enviando, setEnviando] = useState(false);
  // O estado só muda no próximo desenho da tela, e o segundo toque pode vir antes.
  const ocupado = useRef(false);
  const conferindo = useRef(false);
  const fechado = useRef(false);
  useEffect(() => {
    fechado.current = false;
    return () => void (fechado.current = true);
  }, []);
  const campo = useRef<HTMLTextAreaElement>(null);
  const robo = useRef<HTMLDivElement>(null);
  const id = useId();

  const escrever = (novo: string) => {
    setTexto(novo);
    guardarRascunho(artigo, paiId, novo);
    if (problema?.onde === 'campo') setProblema(null);
    // Deixa a verificação pronta. Se falhar agora, tenta de novo no envio.
    if (novo) void carregarRobo().catch(() => {});
  };

  async function enviar(evento: SubmitEvent) {
    evento.preventDefault();
    if (ocupado.current) return;
    const validado = validarTexto(texto);
    if ('erro' in validado) {
      setProblema({ onde: 'campo', texto: validado.erro });
      campo.current!.focus();
      return;
    }
    ocupado.current = true;
    setEnviando(true);
    setProblema(null);
    setProblema(await tentar(validado.texto));
    setEnviando(false);
    ocupado.current = false;
  }

  async function tentar(pronto: string): Promise<Problema | null> {
    conferindo.current = true;
    const ficha = await pedirFicha(robo.current!, chave).catch(() => null);
    conferindo.current = false;
    // A pessoa cancelou ou abriu outra resposta enquanto a verificação corria.
    if (fechado.current) return null;
    if (!ficha) return { onde: 'envio', texto: 'Não consegui confirmar que você não é um robô. Tente de novo.' };
    const resultado = await pedir<Comentario>('POST', `/api/artigos/${artigo}/comentarios`, { texto: pronto, paiId, robo: ficha });
    if (resultado.ok) {
      escrever('');
      aoPublicar(resultado.valor);
      return null;
    }
    if (resultado.status === 401) return { onde: 'sessao' };
    return { onde: 'envio', texto: resultado.erro ?? 'Não consegui enviar. Seu texto continua aqui; tente de novo.' };
  }

  const comErro = problema?.onde === 'campo';
  return (
    <form className="formulario" onSubmit={enviar} noValidate>
      <label className={paiId ? 'rotulo' : 'pergunta'} htmlFor={`${id}-texto`}>{rotulo}</label>
      <textarea
        id={`${id}-texto`}
        ref={campo}
        value={texto}
        placeholder={paiId ? undefined : 'Conte o seu caso, mesmo que discorde.'}
        autoFocus={focar}
        readOnly={enviando}
        aria-invalid={comErro || undefined}
        aria-describedby={comErro ? `${id}-problema` : undefined}
        onChange={(evento) => escrever(evento.target.value)}
      />
      <div role="alert" id={`${id}-problema`} className={comErro ? 'erro-do-campo' : undefined}>
        {problema?.onde === 'campo' && problema.texto}
        {problema?.onde === 'envio' && <Aviso tipo="erro">{problema.texto}</Aviso>}
        {problema?.onde === 'sessao' && (
          <Aviso tipo="atencao">
            Sua entrada venceu. Seu texto está guardado. <a className="toque" href={entrar}>Entrar de novo</a>
          </Aviso>
        )}
      </div>
      <div ref={robo} />
      <div className="envio">
        {/* aria-disabled, e não disabled, para o foco não se perder. */}
        <button className="vm-button" type="submit" aria-disabled={enviando}>{enviando ? 'Enviando…' : botao}</button>
        {aoCancelar ? (
          <button
            className="vm-button quiet"
            type="button"
            onClick={() => {
              // Depois que o texto partiu, não dá mais para voltar atrás.
              if (ocupado.current && !conferindo.current) return;
              guardarRascunho(artigo, paiId, '');
              aoCancelar();
            }}
          >
            Cancelar
          </button>
        ) : (
          <p className="muted">Você entrou como {nome}. <a className="toque" href="/conta">Sua conta</a></p>
        )}
      </div>
    </form>
  );
}
