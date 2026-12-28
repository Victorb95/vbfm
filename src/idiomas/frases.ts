import type { TipoDePost } from '../conteudo/tipos';
import type { Idioma } from './idioma';

const pt = {
  pularParaOTexto: 'Pular para o texto',
  paginaInicial: 'Página inicial',
  menu: 'Principal',
  idioma: 'Idioma',
  posts: 'Posts',
  notas: 'Notas',
  projetos: 'Projetos',
  sobre: 'Sobre',
  privacidade: 'Privacidade',

  pensaDiferente: 'Pensa diferente? Me conta.',
  escreverParaMim: 'Escrever para mim',

  ultimoPost: 'Último post',
  descricaoDosPosts: 'Textos do Victor Machado sobre tecnologia, com busca e filtro por assunto.',
  descricaoDasNotas: 'Curtas e às vezes incompletas. É o que eu quero lembrar depois.',
  descricaoDosProjetos: 'O que construí, as decisões que tomei e o que faria diferente.',
  nenhumPost: 'Ainda não publiquei nenhum post.',
  nenhumaNota: 'Ainda não publiquei nenhuma nota.',
  nenhumProjeto: 'Ainda não publiquei nenhum projeto.',

  buscarNosTextos: 'Buscar nos textos',
  exemploNosTextos: 'Ex.: pedido, container',
  nadaNosTextos: 'Nada com essas palavras ainda. Tente um termo mais curto ou outro assunto.',
  buscarNasNotas: 'Buscar nas notas',
  exemploNasNotas: 'Ex.: logs',
  nadaNasNotas: 'Nenhuma nota com essas palavras. Tente um termo mais curto.',
  filtrarPorAssunto: 'Filtrar por assunto',
  todos: 'Todos',

  tipos: { artigo: 'Artigo', 'pensando-alto': 'Pensando alto' } as Record<TipoDePost, string>,
  /** Quando o texto não traz uma pergunta. */
  oQueVocePensa: 'E você, o que pensa?',
  minutosDeLeitura: (minutos: number) => `${minutos} min de leitura`,
  pensadoEm: (data: string) => `Pensado em ${data}`,
  revistoEm: (data: string) => `Revisto em ${data}`,
  nesteTexto: 'Neste texto',
  meConteComoFoi: 'Me conte como foi',
  mudeiDeIdeia: 'Mudei de ideia sobre isto.',
  oQuePensoHoje: 'O que penso hoje está em',

  projeto: 'Projeto',
  abrirOProjeto: 'Abrir o projeto',
  meConteComo: 'Me conte como',
  endereco: 'Endereço',
  ondeRoda: 'Onde roda',
  codigo: 'Código',

  paginaNaoEncontrada: 'Página não encontrada',
  naoAchei: 'Não achei esta página.',
  enderecoErrado: 'O endereço pode ter sido digitado errado ou ter mudado.',
  voltarParaOInicio: 'Voltar para o início',

  entrar: 'Entrar',
  entreParaComentar: 'Entre para comentar',
  entradaFalhou: 'Não consegui concluir a entrada. Tente de novo.',
  useUmaConta: 'Use uma conta que você já tem. Eu não vejo nem guardo a sua senha.',
  continuarCom: (provedor: string) => `Continuar com ${provedor}`,
  oQueRecebo: 'Recebo só o seu nome e a sua foto. Os dois aparecem no comentário. Você pode apagar tudo quando quiser.',
  comoCuidoDosDados: 'Como cuido dos seus dados',
  comentariosPrecisamDeJavaScript: 'Os comentários precisam de JavaScript. Se preferir, escreva para',
  comentariosDesligados: 'Os comentários ficam desligados neste endereço de teste.',

  suaConta: 'Sua conta',
  servidorFalhou: 'Não consegui falar com o servidor. Tente de novo.',
  naoEntrou: 'Você não entrou. Só precisa entrar quem quer comentar.',
  entrouComo: 'Você entrou como',
  contaBanida: 'Sua conta não pode mais comentar neste site.',
  sair: 'Sair',
  apagarMinhaConta: 'Apagar minha conta',
  precisaDeJavaScript: 'Esta página precisa de JavaScript.',
  apagarTudo: 'Apagar tudo?',
  oQueSome: 'Seu nome, sua foto e todos os seus comentários somem. Não dá para desfazer.',
  cancelar: 'Cancelar',
  apagar: 'Apagar',
};

export type Frases = typeof pt;

const en: Frases = {
  pularParaOTexto: 'Skip to the text',
  paginaInicial: 'Home page',
  menu: 'Main',
  idioma: 'Language',
  posts: 'Posts',
  notas: 'Notes',
  projetos: 'Projects',
  sobre: 'About',
  privacidade: 'Privacy',

  pensaDiferente: 'Think differently? Tell me.',
  escreverParaMim: 'Write to me',

  ultimoPost: 'Latest post',
  descricaoDosPosts: 'Victor Machado’s writing about technology, with search and topic filters.',
  descricaoDasNotas: 'Short and sometimes incomplete. It’s what I want to remember later.',
  descricaoDosProjetos: 'What I built, the decisions I made, and what I would do differently.',
  nenhumPost: 'I haven’t published any posts in English yet.',
  nenhumaNota: 'I haven’t published any notes in English yet.',
  nenhumProjeto: 'I haven’t published any projects in English yet.',

  buscarNosTextos: 'Search the texts',
  exemploNosTextos: 'E.g. order, container',
  nadaNosTextos: 'Nothing with those words yet. Try a shorter term or another topic.',
  buscarNasNotas: 'Search the notes',
  exemploNasNotas: 'E.g. logs',
  nadaNasNotas: 'No notes with those words. Try a shorter term.',
  filtrarPorAssunto: 'Filter by topic',
  todos: 'All',

  tipos: { artigo: 'Article', 'pensando-alto': 'Thinking out loud' },
  oQueVocePensa: 'And you, what do you think?',
  minutosDeLeitura: (minutos) => `${minutos} min read`,
  pensadoEm: (data) => `Thought on ${data}`,
  revistoEm: (data) => `Revised on ${data}`,
  nesteTexto: 'In this text',
  meConteComoFoi: 'Tell me how it went',
  mudeiDeIdeia: 'I changed my mind about this.',
  oQuePensoHoje: 'What I think today is in',

  projeto: 'Project',
  abrirOProjeto: 'Open the project',
  meConteComo: 'Tell me how',
  endereco: 'Address',
  ondeRoda: 'Where it runs',
  codigo: 'Code',

  paginaNaoEncontrada: 'Page not found',
  naoAchei: 'I couldn’t find this page.',
  enderecoErrado: 'The address may have been mistyped or may have changed.',
  voltarParaOInicio: 'Back to the home page',

  entrar: 'Sign in',
  entreParaComentar: 'Sign in to comment',
  entradaFalhou: 'I couldn’t complete the sign-in. Please try again.',
  useUmaConta: 'Use an account you already have. I never see or store your password.',
  continuarCom: (provedor) => `Continue with ${provedor}`,
  oQueRecebo: 'I only receive your name and photo. Both appear on your comment. You can delete everything whenever you want.',
  comoCuidoDosDados: 'How I take care of your data',
  comentariosPrecisamDeJavaScript: 'Comments need JavaScript. If you prefer, write to',
  comentariosDesligados: 'Comments are turned off on this test address.',

  suaConta: 'Your account',
  servidorFalhou: 'I couldn’t reach the server. Please try again.',
  naoEntrou: 'You are not signed in. Only people who want to comment need to sign in.',
  entrouComo: 'You are signed in as',
  contaBanida: 'Your account can no longer comment on this site.',
  sair: 'Sign out',
  apagarMinhaConta: 'Delete my account',
  precisaDeJavaScript: 'This page needs JavaScript.',
  apagarTudo: 'Delete everything?',
  oQueSome: 'Your name, your photo and all your comments will be gone. This can’t be undone.',
  cancelar: 'Cancel',
  apagar: 'Delete',
};

/** Só existem nas páginas em inglês. */
export const SO_EM_INGLES = {
  semTraducao: 'This text is only available in Portuguese.',
  traducaoAtrasada: 'The Portuguese version is newer than this translation.',
  lerOriginal: 'Read it in Portuguese',
  emPortugues: '(in Portuguese)',
};

export const frases = (idioma: Idioma): Frases => ({ pt, en })[idioma];
