-- Uma por conta. Sem data, porque o site não precisa dela.
CREATE TABLE curtidas_de_textos (
  artigo TEXT NOT NULL,
  conta_id TEXT NOT NULL REFERENCES contas (id) ON DELETE CASCADE,
  PRIMARY KEY (artigo, conta_id)
);
CREATE INDEX curtidas_de_textos_por_conta ON curtidas_de_textos (conta_id);

CREATE TABLE curtidas_de_comentarios (
  comentario_id TEXT NOT NULL REFERENCES comentarios (id) ON DELETE CASCADE,
  conta_id TEXT NOT NULL REFERENCES contas (id) ON DELETE CASCADE,
  PRIMARY KEY (comentario_id, conta_id)
);
CREATE INDEX curtidas_de_comentarios_por_conta ON curtidas_de_comentarios (conta_id);
