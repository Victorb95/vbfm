import type { Provedor } from './comentarios/tipos';
import type { Idioma } from './idiomas/idioma';

type Site = {
  autor: string;
  frase: Record<Idioma, string>;
  descricao: Record<Idioma, string>;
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
  frase: {
    pt: 'É assim que penso hoje. Até encontrar um jeito melhor.',
    en: 'This is how I think today. Until I find a better way.',
  },
  descricao: {
    pt: 'Sou o Victor Machado e trabalho com tecnologia. Escrevo aqui para organizar o que penso, consultar depois e ouvir quem pensa diferente.',
    en: 'I’m Victor Machado and I work in technology. I write here to organize what I think, to come back to it later, and to hear from people who think differently.',
  },
  email: 'contato@vbfm.dev',
  github: 'https://github.com/Victorb95',
  turnstile: '0x4AAAAAAHEsPqb39ju1eIMC',
  entrarCom: [{ provedor: 'github', nome: 'GitHub' }],
};
