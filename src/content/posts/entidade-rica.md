---
tipo: artigo
titulo: "Entidade rica: quem deve saber as regras de um pedido?"
resumo: "Por que prefiro que o pedido conheça as próprias regras, com ou sem DDD, e quando eu não faria assim."
assuntos: [Modelagem]
nivel: intermediario
pensadoEm: 2026-12-27
pergunta: "Você já trabalhou em um projeto em que isso atrapalhou mais do que ajudou?"
---

Imagine um PR em que a classe `Pedido` só tem `get` e `set`, e todas as regras estão em um `PedidoService`. Funciona? Funciona. Não há um problema funcional com essa abordagem.

A questão é outra: quem deve saber como um pedido pode ser criado ou alterado? Hoje, a minha resposta é: o próprio pedido.

## O pedido que aceita qualquer coisa

```csharp
public class Pedido
{
    public List<ItemPedido> Itens { get; set; } = new();
    public StatusPedido Status { get; set; }
}
```

Essa classe guarda dados, mas não sabe nada sobre eles. Um pedido sem itens é aceito. Um pedido já enviado pode virar cancelado com uma linha, em qualquer lugar do código.

Para isso não acontecer, cada parte do sistema que mexe com pedidos precisa lembrar das regras. Com o tempo, várias partes do código implementam a mesma regra, e basta uma esquecer.

## O pedido que conhece as próprias regras

```csharp
public class Pedido
{
    private readonly List<ItemPedido> _itens;

    public IReadOnlyCollection<ItemPedido> Itens
        => _itens.AsReadOnly();
    public StatusPedido Status { get; private set; }

    public Pedido(IEnumerable<ItemPedido> itens)
    {
        _itens = itens.ToList();

        if (_itens.Count == 0)
            throw new RegraDeNegocioException(
                "Um pedido precisa ter pelo menos um item.");

        Status = StatusPedido.Aberto;
    }

    public void Cancelar()
    {
        if (Status == StatusPedido.Enviado)
            throw new RegraDeNegocioException(
                "Um pedido já enviado não pode ser cancelado.");

        Status = StatusPedido.Cancelado;
    }
}
```

Ao trazer essa lógica para a classe, ela se torna o que chamamos de entidade rica. Quem tentar criar um pedido errado recebe o aviso na hora, e o aviso é o mesmo para todo mundo.

## “Mas eu poderia validar no controller”

Poderia, e isso também funciona, enquanto o controller for a única porta de entrada.

O problema aparece quando um job, uma fila ou outro serviço também cria pedidos. Eles não passam pelo controller, então a validação não roda. Na entidade, a regra vale para qualquer um que crie ou altere um pedido por ela.

Isso não significa tirar a validação do controller. Ele ainda pode conferir se a requisição chegou bem formada. A regra de negócio é que fica no pedido.

## Precisa de DDD para isso?

Não. Entidade rica combina muito com DDD, mas eu usaria mesmo em um projeto sem ele.

Para mim, DDD é antes de tudo uma forma de pensar para o negócio. Ele também descreve padrões de código, como entidades e agregados, que atendem bem a essa forma de pensar. Mas o princípio por trás da entidade rica é mais simples, e tem nome antigo.

> **Princípio:** Encapsulamento: quem guarda o dado cuida da regra.

## Quando eu não usaria

Quando a regra fosse simples demais e eu tivesse certeza de que o sistema não cresceria muito. Essa certeza é difícil de ter.

O que eu olharia é quantos pontos do código interagem com a classe. Eu diria que dois, no máximo três pontos distintos. Com tão poucos lugares, ainda dá para lembrar da regra em todos eles. Passou disso, prefiro que o próprio pedido cuide dela.

## É assim que penso hoje

Prefiro que o pedido conheça as próprias regras, porque assim ninguém precisa lembrar delas por ele.
