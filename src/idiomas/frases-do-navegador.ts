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
  voltarAoTexto: 'Voltar para o texto sem entrar',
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
  voltarAoTexto: 'Back to the text without signing in',
  entrar: 'Sign in',
  suaConta: 'Your account',
};

const es: typeof pt = {
  copiar: 'Copiar',
  copiado: 'Copiado',
  codigoCopiado: 'Código copiado',
  naoCopiou: 'No se copió',
  naoFoiPossivelCopiar: 'No se pudo copiar el código',
  buscaNaoCarregou: 'La búsqueda no cargó. La lista completa sigue aquí.',
  umTexto: '1 texto encontrado',
  variosTextos: (quantos) => `${quantos} textos encontrados`,
  voltarAoTexto: 'Volver al texto sin entrar',
  entrar: 'Entrar',
  suaConta: 'Tu cuenta',
};

export const idiomaDaPagina = (): Idioma => idiomaDoCaminho(location.pathname);

export const frasesDoNavegador = () => ({ pt, en, es })[idiomaDaPagina()];
