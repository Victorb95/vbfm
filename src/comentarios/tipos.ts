export type Papel = 'visitante' | 'leitor' | 'banido' | 'dono';

export type Provedor = 'github' | 'google';

export type Acao = 'comentar' | 'curtir' | 'denunciar' | 'excluir' | 'banir' | 'verBanidos' | 'desbanir' | 'apagarConta';

export type Conta = { id: string; nome: string; foto: string | null; papel: Papel };

export type Curtidas = {
  total: number;
  /** Quem está lendo curtiu. */
  minha: boolean;
};

export type Comentario = {
  id: string;
  /** Só as respostas têm. */
  paiId: string | null;
  /** Nulo quando o comentário foi removido e só guarda o lugar das respostas. */
  texto: string | null;
  /** Data e hora em ISO 8601. */
  criadoEm: string;
  /** Nulo quando o comentário foi removido. */
  autor: { nome: string; foto: string | null; dono: boolean } | null;
  /** Escrito por quem está lendo. */
  meu: boolean;
  curtidas: Curtidas;
};

export type Banido = {
  id: string;
  /** Nulo quando a pessoa apagou a conta e só resta o identificador dela no provedor. */
  nome: string | null;
  provedor: Provedor;
  banidoEm: string;
};
