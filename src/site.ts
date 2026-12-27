import type { Provedor } from './comentarios/tipos';

type Site = {
  autor: string;
  frase: string;
  descricao: string;
  /** Sem valor, o link ou botão correspondente não aparece. */
  email?: string;
  github?: string;
  linkedin?: string;
  /** Chave pública do Turnstile, que confere se quem comenta é uma pessoa. Sem ela, o artigo mostra o e-mail. */
  turnstile?: string;
  /** Botões da página Entrar. Cada um precisa das chaves do provedor na Cloudflare. */
  entrarCom: { provedor: Provedor; nome: string }[];
};

export const site: Site = {
  autor: 'Victor Machado',
  frase: 'É assim que penso hoje. Até encontrar um jeito melhor.',
  descricao:
    'Sou o Victor Machado e trabalho com tecnologia. Escrevo aqui para organizar o que penso, consultar depois e ouvir quem pensa diferente.',
  email: 'contato@vbfm.dev',
  github: 'https://github.com/Victorb95',
  entrarCom: [{ provedor: 'github', nome: 'GitHub' }],
};
