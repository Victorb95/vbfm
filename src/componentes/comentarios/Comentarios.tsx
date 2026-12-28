import { useEffect, useRef, useState } from 'react';
import { emOrdem } from '../../comentarios/arvore';
import { pode } from '../../comentarios/regras';
import type { Comentario, Conta } from '../../comentarios/tipos';
import { frasesDosComentarios } from '../../idiomas/frases-dos-comentarios';
import type { Idioma } from '../../idiomas/idioma';
import { mostrarNoTopo } from '../../navegador/topo';
import { pedir } from './api';
import { Aviso, type TipoDeAviso } from './Aviso';
import { Dialogo } from './Dialogo';
import { mudarCurtida } from './Curtir';
import { Formulario } from './Formulario';
import { Item } from './Item';
import { lerRascunho, resgatarRascunhos } from './rascunho';

type Props = {
  /** Vem de chaveDe(), a mesma nas duas línguas. */
  artigo: string;
  pergunta: string;
  chave: string;
  idioma: Idioma;
  enderecos: { entrar: string; conta: string; artigo: string };
};
type Lista = { conta: Conta | null; comentarios: Comentario[] };
type Janela = { acao: 'excluir' | 'banir'; comentario: Comentario };

const TITULO = 'comentarios-titulo';

export default function Comentarios({ artigo, pergunta, chave, idioma, enderecos }: Props) {
  const t = frasesDosComentarios(idioma);
  // Antes de o navegador assumir, a página não diz que está carregando: sem JavaScript, nunca carregaria.
  const [situacao, setSituacao] = useState<'parada' | 'carregando' | 'pronta' | 'falhou'>('parada');
  const [conta, setConta] = useState<Conta | null>(null);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const [janela, setJanela] = useState<Janela | null>(null);
  const [aviso, setAviso] = useState<{ tipo: TipoDeAviso; texto: string } | null>(null);
  /** Id do elemento que recebe o foco depois do próximo desenho da tela. */
  const [foco, setFoco] = useState<string | null>(null);
  const agindo = useRef(false);
  /** Comentários com uma curtida a caminho. */
  const curtindo = useRef(new Set<string>());
  /** Se foi a pessoa que abriu a resposta, e não um rascunho guardado. */
  const pediu = useRef(false);
  /** Muda quando o texto guardado do campo principal muda por fora dele. */
  const [vezes, setVezes] = useState(0);

  const entrarEVoltar = (ancora: string) => `${enderecos.entrar}?volta=${encodeURIComponent(`${enderecos.artigo}#${ancora}`)}`;
  const entrar = entrarEVoltar('comentarios');
  const buscar = () => pedir<Lista>('GET', `/api/artigos/${artigo}/comentarios`);

  function receber({ conta, comentarios }: Lista) {
    setConta(conta);
    setComentarios(comentarios);
    if (!conta || !pode(conta.papel, 'comentar')) return;
    const noAr = new Set(comentarios.filter(({ autor }) => autor).map(({ id }) => id));
    if (!resgatarRascunhos(artigo, noAr)) return;
    setVezes((antes) => antes + 1);
    setAviso({ tipo: 'atencao', texto: t.respondidoSaiu });
  }

  async function carregar() {
    setSituacao('carregando');
    const resultado = await buscar();
    if (!resultado.ok) return setSituacao('falhou');
    const { conta, comentarios } = resultado.valor;
    receber(resultado.valor);
    setSituacao('pronta');
    mostrarNoTopo(conta);
    if (conta && pode(conta.papel, 'comentar')) {
      setRespondendo(comentarios.find(({ id, autor }) => autor && lerRascunho(artigo, id))?.id ?? null);
    }
    if (location.hash.startsWith('#c-')) setFoco(location.hash.slice(1));
  }

  useEffect(() => void carregar(), []);
  useEffect(() => {
    if (!foco) return;
    document.getElementById(foco)?.focus();
    setFoco(null);
  }, [foco]);

  function publicado(novo: Comentario) {
    setComentarios((atuais) => [...atuais, novo]);
    setRespondendo((atual) => (atual === novo.paiId ? null : atual));
    setAviso({ tipo: 'certo', texto: t.publicado });
    setFoco(`c-${novo.id}`);
  }

  function falhou(status: number) {
    const texto = status === 401 ? t.entradaVenceu : t.naoConseguiu;
    setAviso({ tipo: 'erro', texto });
  }

  /** Faz uma ação por vez, para um toque duplo não valer por dois. */
  async function agir(tarefa: () => Promise<void>) {
    if (agindo.current) return;
    agindo.current = true;
    setAviso(null);
    await tarefa();
    agindo.current = false;
  }

  async function curtir({ id, curtidas }: Comentario) {
    if (curtindo.current.has(id)) return;
    curtindo.current.add(id);
    setAviso(null);
    const resultado = await mudarCurtida(`/api/comentarios/${id}/curtida`, curtidas, (novas) =>
      setComentarios((atuais) => atuais.map((um) => (um.id === id ? { ...um, curtidas: novas } : um))),
    );
    curtindo.current.delete(id);
    if (resultado.ok) return;
    if (resultado.erro) setAviso({ tipo: 'erro', texto: resultado.erro });
    else falhou(resultado.status);
  }

  const denunciar = ({ id }: Comentario) =>
    agir(async () => {
      const resultado = await pedir('POST', `/api/comentarios/${id}/denuncia`);
      if (resultado.ok) setAviso({ tipo: 'certo', texto: t.obrigado });
      else if (resultado.erro && resultado.status !== 401) setAviso({ tipo: 'erro', texto: resultado.erro });
      else falhou(resultado.status);
    });

  const confirmar = ({ acao, comentario }: Janela, valor: string) => {
    setJanela(null);
    if (!valor) return;
    void agir(async () => {
      const caminho = `/api/comentarios/${comentario.id}`;
      const resultado =
        acao === 'excluir'
          ? await pedir('DELETE', caminho)
          : await pedir('POST', `${caminho}/banir`, { apagar: valor === 'apagar' });
      // Se outra pessoa excluiu antes, o resultado é o mesmo.
      if (!resultado.ok && !(acao === 'excluir' && resultado.status === 404)) return falhou(resultado.status);
      setAviso({ tipo: 'certo', texto: acao === 'excluir' ? t.excluido : t.banida });
      const novos = await buscar();
      if (!novos.ok) return setSituacao('falhou');
      receber(novos.valor);
      setFoco(maisPerto(comentario.id, novos.valor.comentarios));
    });
  };

  /** O comentário, se ainda está na tela, ou o vizinho que ficou, ou o título. */
  function maisPerto(id: string, novos: Comentario[]): string {
    const antes = emOrdem(comentarios).map(({ comentario }) => comentario.id);
    const ficaram = new Set(novos.map((comentario) => comentario.id));
    const lugar = antes.indexOf(id);
    const vizinho = [...antes.slice(lugar), ...antes.slice(0, lugar).reverse()].find((outro) => ficaram.has(outro));
    return vizinho ? `c-${vizinho}` : TITULO;
  }

  const papel = conta?.papel ?? 'visitante';
  const formulario = conta && pode(papel, 'comentar') ? { artigo, chave, idioma, entrar, enderecoDaConta: enderecos.conta, nome: conta.nome, aoPublicar: publicado } : null;

  return (
    <>
      <div className="vm-question">
        {formulario ? (
          <Formulario {...formulario} key={vezes} paiId={null} rotulo={pergunta} botao={t.enviarComentario} />
        ) : (
          <>
            <p>{pergunta}</p>
            {situacao === 'pronta' && papel === 'visitante' && <a className="vm-button" href={entrar}>{t.entrarParaComentar}</a>}
            {papel === 'banido' && (
              <div className="banida"><Aviso tipo="atencao">{t.contaBanida}</Aviso></div>
            )}
          </>
        )}
      </div>

      <div>
        <h2 className="h2" id={TITULO} tabIndex={-1}>{t.comentarios}</h2>
        {situacao === 'carregando' && <p className="muted recado">{t.carregando}</p>}
        {situacao === 'falhou' && (
          <div className="recado" role="alert">
            <Aviso tipo="erro">{t.naoCarregou}</Aviso>
            <button className="vm-button quiet" type="button" onClick={() => void carregar()}>{t.tentarDeNovo}</button>
          </div>
        )}
        {situacao === 'pronta' && comentarios.length === 0 && <p className="recado">{t.ninguemComentou}</p>}
        {situacao === 'pronta' && comentarios.length > 0 && (
          <ol className="lista-de-comentarios">
            {emOrdem(comentarios).map((item) => {
              const { comentario } = item;
              return (
                <li key={comentario.id}>
                  <Item
                    {...item}
                    papel={papel}
                    idioma={idioma}
                    entrar={entrarEVoltar(`c-${comentario.id}`)}
                    aoCurtir={() => void curtir(comentario)}
                    aoResponder={() => {
                      pediu.current = true;
                      setAviso(null);
                      setRespondendo(comentario.id);
                    }}
                    aoDenunciar={() => void denunciar(comentario)}
                    aoExcluir={() => setJanela({ acao: 'excluir', comentario })}
                    aoBanir={() => setJanela({ acao: 'banir', comentario })}
                  >
                    {formulario && respondendo === comentario.id && (
                      <Formulario
                        {...formulario}
                        paiId={comentario.id}
                        focar={pediu.current}
                        rotulo={t.suaResposta}
                        botao={t.enviarResposta}
                        aoCancelar={() => {
                          setRespondendo(null);
                          setFoco(`responder-${comentario.id}`);
                        }}
                      />
                    )}
                  </Item>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="aviso-dos-comentarios" role="status">{aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}</div>

      {janela?.acao === 'excluir' && (
        <Dialogo
          titulo={t.excluirEste}
          cancelar={t.cancelar}
          texto={t.naoDaParaDesfazer}
          botoes={[{ valor: 'excluir', nome: t.excluir }]}
          aoFechar={(valor) => confirmar(janela, valor)}
        />
      )}
      {janela?.acao === 'banir' && (
        <Dialogo
          titulo={`${t.banirQuem(janela.comentario.autor!.nome)}?`}
          cancelar={t.cancelar}
          texto={t.oQueBanirFaz(janela.comentario.autor!.nome)}
          botoes={[
            { valor: 'manter', nome: t.banirEManter },
            { valor: 'apagar', nome: t.banirEApagar },
          ]}
          aoFechar={(valor) => confirmar(janela, valor)}
        />
      )}
    </>
  );
}
