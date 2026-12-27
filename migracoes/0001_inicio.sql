CREATE TABLE contas (
  id TEXT PRIMARY KEY,
  provedor TEXT NOT NULL CHECK (provedor IN ('github', 'google')),
  externo TEXT NOT NULL,
  nome TEXT NOT NULL,
  foto TEXT,
  criada_em TEXT NOT NULL,
  UNIQUE (provedor, externo)
);

-- Guarda o resumo do token. Quem ler o banco não consegue entrar na conta de ninguém.
CREATE TABLE sessoes (
  resumo TEXT PRIMARY KEY,
  conta_id TEXT NOT NULL REFERENCES contas (id) ON DELETE CASCADE,
  expira_em TEXT NOT NULL
);
CREATE INDEX sessoes_por_conta ON sessoes (conta_id);

-- Removido fica sem texto e sem conta, e só existe enquanto tiver respostas.
CREATE TABLE comentarios (
  id TEXT PRIMARY KEY,
  artigo TEXT NOT NULL,
  pai_id TEXT REFERENCES comentarios (id),
  conta_id TEXT REFERENCES contas (id),
  texto TEXT,
  criado_em TEXT NOT NULL,
  removido_em TEXT,
  CHECK ((removido_em IS NULL) = (texto IS NOT NULL AND conta_id IS NOT NULL))
);
CREATE INDEX comentarios_por_artigo ON comentarios (artigo);
CREATE INDEX comentarios_por_pai ON comentarios (pai_id);
CREATE INDEX comentarios_por_conta ON comentarios (conta_id);
CREATE INDEX comentarios_removidos ON comentarios (removido_em) WHERE removido_em IS NOT NULL;

CREATE TABLE denuncias (
  comentario_id TEXT NOT NULL REFERENCES comentarios (id) ON DELETE CASCADE,
  conta_id TEXT NOT NULL REFERENCES contas (id) ON DELETE CASCADE,
  criada_em TEXT NOT NULL,
  PRIMARY KEY (comentario_id, conta_id)
);
CREATE INDEX denuncias_por_conta ON denuncias (conta_id);

-- Conta o limite por hora mesmo que a pessoa exclua o que enviou.
CREATE TABLE envios (
  conta_id TEXT NOT NULL REFERENCES contas (id) ON DELETE CASCADE,
  acao TEXT NOT NULL CHECK (acao IN ('comentar', 'denunciar')),
  criado_em TEXT NOT NULL
);
CREATE INDEX envios_por_conta ON envios (conta_id, acao, criado_em);

-- Não aponta para a conta, para continuar valendo depois que ela é apagada.
CREATE TABLE banidos (
  id TEXT PRIMARY KEY,
  provedor TEXT NOT NULL,
  externo TEXT NOT NULL,
  banido_em TEXT NOT NULL,
  UNIQUE (provedor, externo)
);
