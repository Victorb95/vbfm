---
titulo: "Biblioteca"
resumo: "Um sistema de biblioteca em .NET, ainda em construção, que cresce um problema de cada vez."
pensadoEm: 2026-12-27
pergunta: "Como você sabe que entendeu algo que uma IA ajudou a fazer?"
---

A Biblioteca é uma API para cadastrar livros e controlar empréstimos. Faço com o Claude Code, para aprender .NET.

## Como é construída

O projeto é contado como uma história, em capítulos. Cada capítulo começa com um problema, passa pelas opções e termina em uma decisão registrada junto do código. Expliquei por que em [Uma ideia para aprender arquitetura](/posts/aprender-arquitetura).

Estes são os capítulos que já têm código:

| # | O que aconteceu | O que foi decidido |
|---|---|---|
| 1 | "Precisamos de um catálogo" | Fazer uma API pequena, com os livros em memória |
| 2 | "Cadastraram livro com quantidade -50" | Fazer o próprio livro recusar valores inválidos, como uma [entidade rica](/posts/entidade-rica) |
| 3 | "O service virou depósito de dados" | Separar quem guarda os dados de quem coordena o trabalho |
| 4 | "Reiniciei o servidor e perdi tudo" | Guardar os dados em um banco |
| 5 | "Leitores querem pegar livros emprestados" | Salvar o empréstimo e a saída do exemplar juntos: ou os dois, ou nenhum |
| 6 | "Dois bibliotecários emprestaram o último exemplar" | Conferir se alguém mudou o livro antes de salvar |
| 7 | "Qualquer um consegue apagar livros" | Exigir login e definir o que cada papel pode fazer |
| 8 | "Um leitor trocou o número na URL e viu o empréstimo de outra pessoa" | Conferir de quem é o empréstimo e trocar o número por um código difícil de adivinhar |
| 9 | "Deu erro e ninguém sabe o quê" | Tratar os erros em um só lugar e registrar o que aconteceu |
| 10 | "Tenho medo de mexer e quebrar" | Escrever testes automáticos das regras e da API |
| 11 | "Na minha máquina funciona" | Rodar com Docker, usando o mesmo tipo de banco em todo lugar |
| 12 | "O e-mail de aviso caiu e derrubou o empréstimo" | Enviar o e-mail em segundo plano |
| 13 | "Empréstimos mexe direto nas tabelas do catálogo" | Dividir a aplicação em módulos, que só conversam por contratos |

## Em que ponto está

O código chegou ao capítulo 13 de 20. O próximo passo do roteiro é separar o catálogo em um serviço próprio. Antes disso, estou voltando aos capítulos para entender melhor cada decisão.

## Textos sobre essas decisões

- [Entidade rica: quem deve saber as regras de um pedido?](/posts/entidade-rica)
