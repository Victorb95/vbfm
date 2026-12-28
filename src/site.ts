import type { Provedor } from './comentarios/tipos';
import type { Idioma } from './idiomas/idioma';

type Site = {
  autor: string;
  descricao: Record<Idioma, string>;
  /** Sem valor, o link ou botão correspondente não aparece. */
  email?: string;
  github?: string;
  linkedin?: string;
  /** Chave pública do Turnstile, que confere se quem comenta é uma pessoa. Sem ela, o texto mostra o e-mail. */
  turnstile?: string;
  /** Botões da página Entrar. Cada um precisa das chaves do provedor na Cloudflare. */
  entrarCom: { provedor: Provedor; nome: string }[];
};

export const site: Site = {
  autor: 'Victor Machado',
  descricao: {
    pt: 'Sou o Victor Machado e trabalho com tecnologia. Escrevo aqui para organizar o que penso, consultar depois e ouvir quem pensa diferente.',
    en: 'I’m Victor Machado and I work in technology. I write here to organize what I think, to come back to it later, and to hear from people who think differently.',
    es: 'Soy Victor Machado y trabajo con tecnología. Escribo aquí para organizar lo que pienso, consultarlo después y escuchar a quienes piensan diferente.',
  },
  email: 'contato@vbfm.dev',
  github: 'https://github.com/Victorb95',
  linkedin: 'https://www.linkedin.com/in/vbfm',
  turnstile: '0x4AAAAAAHEsPqb39ju1eIMC',
  entrarCom: [{ provedor: 'github', nome: 'GitHub' }],
};
