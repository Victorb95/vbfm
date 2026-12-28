# Site vbfm.dev

Site pessoal do Victor Machado, com posts, notas e projetos. O código e os nomes são em português, sem acento.

O repositório é público. Não coloque aqui rascunhos, segredos, assuntos internos do trabalho, nem o nome completo ou o e-mail pessoal do Victor. Isso vale também para mensagens de commit e pull requests. O site mostra só "Victor Machado".

## Quando o Victor disser "publica este texto"

O rascunho fica em um documento do Claude. Só o texto pronto entra no repositório.

1. Leia o documento indicado. Se não estiver claro qual é, pergunte.
2. Crie uma branch só para esse texto.
3. Se for um post, confirme o tipo: `artigo` tem início, meio e fim; `pensando-alto` conta o que ele tem feito e pensado.
4. Grave o texto em `src/content/posts`, `src/content/notas` ou `src/content/projetos`. **Não mude as palavras dele.** Se achar um erro, mostre e pergunte.
5. Escolha um nome de arquivo curto, sem acento, como `entidade-rica.md`. O nome vira o endereço e não muda depois de publicado.
6. Preencha os campos da tabela do `README.md`. Pergunte pelos que faltarem; não invente.
7. Procure posts, notas e projetos do site ligados a este texto. Se ele não citar algum, mostre ao Victor onde o link caberia. Basta um dos lados citar o outro.
8. Rode `npm run check`, `npm test` e `npm run build`.
9. Abra um pull request só com esse texto e entregue ao Victor o endereço de teste.
10. Junte na `main` apenas depois de o Victor dizer que sim. Juntar publica o texto.

Para corrigir um texto publicado, siga os mesmos passos. Em um artigo, se a opinião mudou, preencha `revistoEm`. Se virou outro artigo, preencha `substituidoPor` no antigo. O pensando alto não tem esses campos: se a opinião mudou, é outro texto.

## Quando o Victor disser "traduz este texto"

1. O texto em português precisa estar publicado. Se ele não disser a língua, pergunte: inglês, espanhol ou as duas.
2. Escreva o rascunho, sempre a partir do português, em um documento do Claude, fora do repositório.
3. Espere o Victor revisar e aprovar as palavras, os assuntos e o nome do arquivo.
4. Grave em `src/content/en` ou `src/content/es`, com os campos da seção "Traduzir um texto" do `README.md`.
5. Siga os passos 2 e 7 a 10 de "publica este texto".

Ao corrigir um texto que já tem tradução, diga ao Victor que as traduções vão ficar atrasadas e ofereça atualizar. Só artigos avisam isso ao leitor.

## Comandos

- `npm run dev`: abre o site no computador. A busca não funciona nele, porque o índice nasce no build.
- `npm run check`: confere os tipos.
- `npm test`: testes das regras de conteúdo e do servidor.
- `npm run test:navegador`: testes no navegador, em 360 e 1280 px. Usa os textos de `tests/conteudo`, não os do site.

Não rode `npm run publicar`: ele publica de verdade. Quem roda é a Cloudflare.

Não rode `npm test` ao mesmo tempo que outro build.

## Regras do visual

- Cores só pelas variáveis de `src/estilos/tokens.css`. Azul e as cores de estado também podem dar destaque ao que não é clicável.
- Toda frase nova do site entra nas três línguas, em `src/idiomas`.
- Nenhuma letra menor que 16 px. Botões e links de menu com pelo menos 44 px de altura.
- `/pecas` mostra todas as peças e não existe na `main`.
