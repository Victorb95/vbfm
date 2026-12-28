---
titulo: "Biblioteca"
resumo: "Um sistema de biblioteca em .NET, ainda em construção, que cresce um problema de cada vez."
pensadoEm: 2026-12-27
pergunta: "Como você sabe que entendeu algo que uma IA ajudou a fazer?"
---

A Biblioteca é uma API para cadastrar livros e controlar empréstimos. Faço com o Claude Code, para aprender .NET.

## Como é construída

Cada capítulo começa com um problema, passa pelas opções e termina em uma decisão registrada junto do código.

- **Começou simples:** uma API com os livros em memória.
- **Ganhou regras e banco de dados:** o livro passou a recusar quantidade negativa, e os dados deixaram de sumir quando o servidor reiniciava.
- **Ganhou empréstimos e login:** dois bibliotecários já não conseguem emprestar o mesmo último exemplar.
- **Foi dividida em módulos:** catálogo, empréstimos e identidade, ainda em uma aplicação só.

## Em que ponto está

O código chegou ao capítulo 13 de 20. O próximo passo do roteiro é separar o catálogo em um serviço próprio. Antes disso, estou voltando aos capítulos para entender melhor cada decisão.

## Textos sobre essas decisões

- [Entidade rica: quem deve saber as regras de um pedido?](/artigos/entidade-rica)
