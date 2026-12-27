import { combina, urlsVisiveis, type ItemDaLista } from '../conteudo/lista';

type Pagefind = {
  search(
    termo: string,
    opcoes: { filters: { tipo: string } },
  ): Promise<{ results: { data(): Promise<{ url: string; content: string }> }[] }>;
};

const ESPERA = 200;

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

  function mostrar() {
    const visiveis = new Set(urlsVisiveis(itens, { assunto, encontradas }));
    for (const linha of linhas) linha.hidden = !visiveis.has(linha.dataset.url!);
    for (const botao of botoes) {
      botao.setAttribute('aria-pressed', String(botao.dataset.assunto === (assunto ?? '')));
    }
    const filtrando = assunto !== undefined || encontradas !== undefined;
    avisar(
      !filtrando ? ''
      : visiveis.size === 0 ? vazio
      : visiveis.size === 1 ? '1 texto encontrado'
      : `${visiveis.size} textos encontrados`,
      visiveis.size === 0,
    );
  }

  /** A contagem é só para leitores de tela: quem vê a página já vê a lista. */
  function avisar(texto: string, visivel: boolean) {
    aviso.classList.toggle('so-leitor', !visivel);
    aviso.textContent = texto;
  }

  function escolher(chave: string | undefined) {
    assunto = botoes.some(({ dataset }) => dataset.assunto && dataset.assunto === chave) ? chave : undefined;
    mostrar();
  }

  for (const botao of botoes) {
    botao.addEventListener('click', () => {
      escolher(botao.dataset.assunto);
      const endereco = new URL(location.href);
      if (assunto) endereco.searchParams.set('assunto', assunto);
      else endereco.searchParams.delete('assunto');
      history.replaceState(null, '', endereco);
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

  async function buscar(termo: string, vez: number) {
    try {
      const { results } = await (await carregar()).search(termo, { filters: { tipo } });
      const dados = await Promise.all(results.map((resultado) => resultado.data()));
      if (vez !== ultima) return;
      encontradas = dados
        .filter(({ content }) => combina(termo, content))
        .map(({ url }) => url.replace(/\.html$/, ''));
      mostrar();
    } catch {
      if (vez !== ultima) return;
      encontradas = undefined;
      mostrar();
      avisar('A busca não carregou. A lista completa continua aqui.', true);
    }
  }

  campo.addEventListener('focus', () => void carregar().catch(() => {}), { once: true });
  campo.addEventListener('input', () => {
    // Cada tecla muda a vez, e uma resposta de vez antiga é ignorada.
    const vez = ++ultima;
    clearTimeout(relogio);
    const termo = campo.value.trim();
    if (termo) {
      relogio = window.setTimeout(() => buscar(termo, vez), ESPERA);
    } else {
      encontradas = undefined;
      mostrar();
    }
  });

  escolher(new URLSearchParams(location.search).get('assunto') ?? undefined);
  // Ao voltar para a página, o navegador pode devolver o texto que estava no campo.
  if (campo.value) campo.dispatchEvent(new Event('input'));
}

for (const lista of document.querySelectorAll<HTMLElement>('[data-lista]')) iniciar(lista);
