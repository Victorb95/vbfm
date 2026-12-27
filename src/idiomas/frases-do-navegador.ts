import { idiomaDoCaminho, type Idioma } from './idioma';

// Separadas das outras para o leitor não baixar as frases que já estão na página.
const pt = {
  copiar: 'Copiar',
  copiado: 'Copiado',
  codigoCopiado: 'Código copiado',
  naoCopiou: 'Não copiou',
  naoFoiPossivelCopiar: 'Não foi possível copiar o código',
  buscaNaoCarregou: 'A busca não carregou. A lista completa continua aqui.',
  umTexto: '1 texto encontrado',
  variosTextos: (quantos: number) => `${quantos} textos encontrados`,
  voltarAoArtigo: 'Voltar para o artigo sem entrar',
  entrar: 'Entrar',
  suaConta: 'Sua conta',
};

const en: typeof pt = {
  copiar: 'Copy',
  copiado: 'Copied',
  codigoCopiado: 'Code copied',
  naoCopiou: 'Not copied',
  naoFoiPossivelCopiar: 'Could not copy the code',
  buscaNaoCarregou: 'Search did not load. The full list is still here.',
  umTexto: '1 text found',
  variosTextos: (quantos) => `${quantos} texts found`,
  voltarAoArtigo: 'Back to the article without signing in',
  entrar: 'Sign in',
  suaConta: 'Your account',
};

export const idiomaDaPagina = (): Idioma => idiomaDoCaminho(location.pathname);

export const frasesDoNavegador = () => ({ pt, en })[idiomaDaPagina()];
