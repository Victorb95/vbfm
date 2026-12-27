import { combina, urlsVisiveis, variantes, type ItemDaLista } from '../conteudo/lista';
import { frasesDoNavegador, idiomaDaPagina } from '../idiomas/frases-do-navegador';

type Resultado = { id: string; data(): Promise<{ url: string; content: string }> };
type Pagefind = {
  search(termo: string, opcoes: { filters: { tipo: string } }): Promise<{ results: Resultado[] }>;
};

const ESPERA = 200;
const idioma = idiomaDaPagina();
const t = frasesDoNavegador();

function iniciar(lista: HTMLElement) {
  const { tipo, vazio } = lista.dataset as { tipo: string; vazio: string };
  const linhas = [...lista.querySelectorAll<HTMLElement>('[data-url]')];
  const itens: ItemDaLista[] = linhas.map(({ dataset }) => ({
    url: dataset.url!,
    assuntos: JSON.parse(dataset.assuntos!),
  }));
  const campo = lista.querySelector<HTMLInputElement>('input[type=search]')!;
  const botoes = [...lista.querySelectorAll<HTMLButtonElement>('button[data-assunto]')];
  const aviso = lista.querySelector<HTMLElement>('[role=status]')!;

  let assunto: string | undefined;
  let encontradas: string[] | undefined;
  let falhou = false;

  function mostrar() {
    const visiveis = new Set(urlsVisiveis(itens, { assunto, encontradas }));
    for (const linha of linhas) linha.hidden = !visiveis.has(linha.dataset.url!);
    for (const botao of botoes) {
      botao.setAttribute('aria-pressed', String(botao.dataset.assunto === (assunto ?? '')));
    }
    if (falhou) return avisar(t.buscaNaoCarregou, true);
    const filtrando = assunto !== undefined || encontradas !== undefined;
    avisar(
      !filtrando ? ''
      : visiveis.size === 0 ? vazio
      : visiveis.size === 1 ? t.umTexto
      : t.variosTextos(visiveis.size),
      visiveis.size === 0,
    );
  }

  /** A contagem é só para leitores de tela: quem vê a página já vê a lista. */
  function avisar(texto: string, visivel: boolean) {
    aviso.classList.toggle('so-leitor', !visivel);
    aviso.textContent = texto;
  }

  function escolher(chave: string | null | undefined) {
    assunto = botoes.some(({ dataset }) => dataset.assunto && dataset.assunto === chave) ? chave! : undefined;
    mostrar();
  }

  /** Guarda a escolha no endereço, para ela continuar lá ao voltar de um texto. */
  function guardar(nome: 'assunto' | 'busca', valor: string | undefined) {
    const endereco = new URL(location.href);
    if (valor) endereco.searchParams.set(nome, valor);
    else endereco.searchParams.delete(nome);
    history.replaceState(null, '', endereco);
  }

  for (const botao of botoes) {
    botao.addEventListener('click', () => {
      escolher(botao.dataset.assunto);
      guardar('assunto', assunto);
    });
  }

  let pagefind: Promise<Pagefind> | undefined;
  function carregar(): Promise<Pagefind> {
    // O arquivo só existe depois do build, então o Vite não pode resolvê-lo.
    const arquivo = '/pagefind/pagefind.js';
    pagefind ??= import(/* @vite-ignore */ arquivo);
    pagefind.catch(() => (pagefind = undefined));
    return pagefind;
  }

  let ultima = 0;
  let relogio: number | undefined;

  /** Textos que têm todas as palavras, cada uma no singular ou no plural. */
  async function procurar(termo: string): Promise<Resultado[]> {
    const { search } = await carregar();
    const porPalavra = await Promise.all(
      termo.split(/\s+/).map(async (palavra) => {
        const respostas = await Promise.all(
          variantes(palavra, idioma).map((forma) => search(forma, { filters: { tipo } })),
        );
        return new Map(respostas.flatMap(({ results }) => results.map((r) => [r.id, r] as const)));
      }),
    );
    const [primeira, ...outras] = porPalavra;
    return [...primeira.values()].filter(({ id }) => outras.every((palavra) => palavra.has(id)));
  }

  async function buscar(termo: string, vez: number) {
    try {
      const dados = await Promise.all((await procurar(termo)).map((resultado) => resultado.data()));
      if (vez !== ultima) return;
      encontradas = dados
        .filter(({ content }) => combina(termo, content))
        .map(({ url }) => url.replace(/\.html$/, ''));
      falhou = false;
      mostrar();
    } catch {
      if (vez !== ultima) return;
      encontradas = undefined;
      falhou = true;
      mostrar();
    }
  }

  campo.addEventListener('focus', () => void carregar().catch(() => {}), { once: true });
  campo.addEventListener('input', () => {
    // Cada tecla muda a vez, e uma resposta de vez antiga é ignorada.
    const vez = ++ultima;
    clearTimeout(relogio);
    const termo = campo.value.trim();
    if (termo) {
      relogio = window.setTimeout(() => {
        guardar('busca', termo);
        buscar(termo, vez);
      }, ESPERA);
    } else {
      guardar('busca', undefined);
      encontradas = undefined;
      falhou = false;
      mostrar();
    }
  });

  const inicial = new URLSearchParams(location.search);
  escolher(inicial.get('assunto'));
  campo.value = inicial.get('busca') ?? '';
  if (campo.value) campo.dispatchEvent(new Event('input'));
}

for (const lista of document.querySelectorAll<HTMLElement>('[data-lista]')) iniciar(lista);
