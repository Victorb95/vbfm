# vbfm.dev

Meu site pessoal: posts, notas e projetos sobre como penso tecnologia hoje.

Feito com [Astro](https://astro.build) e TypeScript, com busca do [Pagefind](https://pagefind.app). As páginas são arquivos estáticos, publicados na Cloudflare; só os comentários e as curtidas usam um servidor.

## Rodar no computador

Precisa do Node 22.23.4 ou mais novo.

```bash
npm install
npm run dev
```

## Escrever um texto

Crie um arquivo `.md` em uma destas pastas. O nome do arquivo vira o endereço: `src/content/posts/entidade-rica.md` abre em `/posts/entidade-rica`. Use só letras minúsculas sem acento, números e hífen, sem subpastas. Depois de publicado, não mude o nome, porque os links antigos parariam de funcionar.

| Pasta | Campos obrigatórios | Campos opcionais |
| --- | --- | --- |
| `posts`, com `tipo: artigo` | `titulo`, `resumo`, `assuntos`, `nivel`, `pensadoEm`, `pergunta` | `revistoEm`, `substituidoPor` |
| `posts`, com `tipo: pensando-alto` | `titulo`, `pensadoEm` | `resumo`, `assuntos`, `pergunta` |
| `notas` | `titulo`, `pensadoEm` | `resumo`, `assuntos` |
| `projetos` | `titulo`, `resumo`, `pensadoEm`, `pergunta` | `endereco`, `ondeRoda`, `codigo`, `imagem`, `imagemDescricao` |

```markdown
---
tipo: artigo
titulo: "Entidade rica: quem deve saber as regras de um pedido?"
resumo: "Uma ou duas frases para a lista e para quem compartilhar."
assuntos: [Modelagem]
nivel: intermediario
pensadoEm: 2026-12-27
pergunta: "Você já passou por isso?"
---

O primeiro parágrafo aparece maior.

## Um subtítulo

Os subtítulos formam o índice "Neste texto".

> **Princípio:** Esta frase ganha destaque no ponto em que está.
```

- `tipo` diz o que esperar do post. `artigo` tem início, meio e fim. `pensando-alto` conta o que tenho feito e pensado, sem precisar de conclusão. Ele registra um momento: se a opinião mudar, escreva outro.
- Quando um texto tiver relação com outro, escreva o link no meio dele, como `[Biblioteca](/projetos/biblioteca)`. O outro passa a mostrar este em "Continue por aqui", sem mudar o arquivo dele. Se o link não levar a nenhum texto, o site não é publicado.
- Sem `pergunta`, o pensando alto e as notas terminam com "Pensa diferente? Me conta.".
- As datas usam o formato `AAAA-MM-DD`.
- `nivel` diz quanto o leitor já precisa saber: `iniciante`, `intermediario` ou `avancado`, sem acento.
- O tempo de leitura é calculado do texto: 200 palavras por minuto, mais 2 segundos por linha de código.
- Nos blocos de código, diga a linguagem depois das três crases, como `csharp` ou `ts`.
- Imagens ficam na mesma pasta do texto e entram como `![descrição](./foto.png)`.
- `substituidoPor` recebe o nome do arquivo novo, sem `.md`, e põe um aviso no texto antigo.

Se faltar um campo, ou se uma data ou um nome de arquivo estiver errado, o build para e diz qual arquivo corrigir.

## Traduzir um texto

O site existe em português, inglês e espanhol. Cada texto é traduzido só quando fizer sentido, e pode existir em uma língua e não na outra. A tradução é outro arquivo, em uma destas pastas:

| Língua | Pastas | Exemplo |
| --- | --- | --- |
| Inglês | `src/content/en/posts`, `en/notas`, `en/projetos` | `en/posts/rich-entity.md` abre em `/en/posts/rich-entity` |
| Espanhol | `src/content/es/posts`, `es/notas`, `es/projetos` | `es/projetos/biblioteca.md` abre em `/es/proyectos/biblioteca` |

O nome do arquivo, na língua da tradução, vira o endereço. Os campos são os mesmos nas duas línguas:

| Pasta | Campos obrigatórios | Campos opcionais |
| --- | --- | --- |
| `posts`, de um artigo | `traducaoDe`, `traduzidoEm`, `titulo`, `resumo`, `assuntos`, `pergunta` | |
| `posts`, de um pensando alto | `traducaoDe`, `traduzidoEm`, `titulo` | `resumo`, `assuntos`, `pergunta` |
| `notas` | `traducaoDe`, `traduzidoEm`, `titulo` | `resumo`, `assuntos` |
| `projetos` | `traducaoDe`, `traduzidoEm`, `titulo`, `resumo`, `pergunta` | `ondeRoda`, `imagemDescricao` |

- `traducaoDe` é o nome do arquivo em português, sem `.md`. Tipo, nível, datas, imagem e links vêm dele.
- `ondeRoda` e `imagemDescricao` são obrigatórios quando o original tem.
- Se um artigo tiver `revistoEm` depois de `traduzidoEm`, a página traduzida avisa que está atrasada. Atualize o texto e a data. Notas e projetos não têm esse aviso.
- O destaque se escreve `> **Principle:** ...` em inglês e `> **Principio:** ...` em espanhol.
- O espanhol é neutro, da América Latina, e trata o leitor por "tú".
- Enquanto uma língua não tem nenhum texto, ela não aparece no seletor de língua e o Google não vê as páginas dela.

As frases do site ficam em `src/idiomas`. Sobre e Privacidade têm um arquivo em cada língua: ao mudar um, mude os outros.

## Publicar

1. Abra um pull request com o texto.
2. Confira no endereço de teste.
3. Junte na `main`. O site é atualizado sozinho.

## Testes

```bash
npm run check
npm test
npx playwright install chromium   # só na primeira vez
npm run test:navegador
```

## Comentários

As páginas são arquivos prontos. Um servidor pequeno, em `src/servidor`, responde só em `/api/*`. Se ele falhar, os textos continuam no ar. As regras de quem pode o quê ficam em `src/comentarios` e não dependem da Cloudflare. A tela fica em `src/componentes/comentarios` e usa React, só nas páginas de post, nota e projeto. As versões de um texto em cada língua mostram os mesmos comentários e somam as mesmas curtidas.

Os endereços antigos, `/artigos` e `/en/articles`, levam aos novos por `public/_redirects`. Por dentro, a API e o banco ainda chamam cada texto de `artigo`. Ali, um post é o nome do arquivo, como `entidade-rica`, e os outros levam a pasta na frente, como `projetos.biblioteca`.

O banco é um D1 chamado `vbfm`. Cada mudança nas tabelas é um arquivo novo em `migracoes`; os antigos não mudam.

`npm run publicar` atualiza o banco e depois publica o site. Quem roda é a Cloudflare, quando algo entra na `main`. Se o banco falhar, o site antigo continua no ar.

Os segredos ficam na Cloudflare, em **Settings > Variables and Secrets**, e nunca aqui:

| Segredo | Para que serve |
| --- | --- |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Entrar com o GitHub |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Entrar com o Google |
| `TURNSTILE_SECRET_KEY` | Conferir se quem comenta é uma pessoa. Sem ele, ninguém comenta |
| `EMAIL_AVISO` | Endereço que recebe o aviso de comentário novo ou denúncia. Precisa estar verificado no Email Routing |

Sem o par de um provedor, só o login com ele fica desligado. O botão dele na página Entrar vem de `entrarCom`, em `src/site.ts`.

A chave pública do Turnstile fica em `turnstile`, também em `src/site.ts`. Sem ela, os textos do endereço oficial mostram o botão de e-mail no lugar dos comentários.

Para voltar o banco a um momento dos últimos 7 dias: `npx wrangler d1 time-travel restore DB --timestamp=<data e hora>`. O banco inteiro volta, inclusive o que as pessoas apagaram depois; apague de novo.

Os endereços de teste não têm banco, então neles os comentários e as curtidas ficam desligados. Para ver funcionando, rode os testes no navegador, que usam um banco local com contas de mentira.
