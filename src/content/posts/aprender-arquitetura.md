---
tipo: pensando-alto
titulo: "Uma ideia para aprender arquitetura"
resumo: "Vou tentar aprender como quem acompanha uma história. Ainda não sei se funciona."
assuntos: [Arquitetura, Estudo]
pensadoEm: 2026-12-27
---

Estou aprendendo .NET. Minha base é JavaScript, TypeScript e Node: era isso que se usava onde eu trabalhava antes, e onde estou hoje se usa .NET.

Para aprender, faço a [Biblioteca](/projetos/biblioteca) com o Claude Code. O projeto é contado como uma história: algo acontece na biblioteca, isso cria um problema, e o problema pede uma decisão. As ferramentas só entram quando a história pede.

## A ideia

Hoje, no trabalho, eu tomo decisões de system design e de arquitetura de software. Pensei em estudar como quem acompanha uma história, porque acho que isso pode me ajudar a consolidar o raciocínio, a avaliar o momento da aplicação e a ver como ela evolui com o tempo.

Acredito que é assim que trabalha, na prática, quem é eficiente: atende aos requisitos atuais, mas sempre olhando para o futuro da aplicação. É aplicar engenharia e arquitetura de software na medida certa, com qualidade e sem overengineering.

## Como a história é dividida

O projeto não cresce de uma vez. A história tem 20 capítulos, e cada um segue o mesmo caminho:

1. **Algo acontece na biblioteca.** No capítulo 6, por exemplo, dois bibliotecários emprestam o último exemplar do mesmo livro.
2. **Isso mostra um problema.** O sistema aceitou os dois empréstimos, mas só havia um livro.
3. **O problema pede uma decisão.** As opções são comparadas, e a escolha fica registrada, com o motivo, em um arquivo curto junto do código. Esse registro é conhecido como ADR.
4. **Só então vem o código.**

No fim, a etapa é marcada no git com uma tag, como `cap-06-concorrencia-otimista`. A tag guarda como o código estava naquele ponto. Com isso, dá para voltar a qualquer capítulo, e comparar duas tags seguidas mostra só o que aquela decisão mudou.

## Por que parei no capítulo 13

Também uso o Claude Code no estilo de resposta Learning, porque o objetivo é aprender, e não só ver o código pronto. Mesmo assim, o código já chegou ao capítulo 13, que divide a aplicação em módulos, e o meu entendimento ainda não chegou lá. Por isso pedi para o Claude Code parar.

Agora vou voltar aos capítulos. Não sei se vai dar certo, mas acho que pode dar, e vou tentar. Depois conto aqui como está indo e a minha opinião.
