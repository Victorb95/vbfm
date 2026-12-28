---
traducaoDe: entidade-rica
traduzidoEm: 2026-12-27
titulo: "Rich entity: who should know the rules of an order?"
resumo: "Why I prefer that the order knows its own rules, with or without DDD, and when I wouldn’t do it this way."
assuntos: [Modeling]
pergunta: "Have you ever worked on a project where this got in the way more than it helped?"
---

Imagine a PR where the `Order` class only has `get` and `set`, and all the rules live in an `OrderService`. Does it work? It does. There is no functional problem with this approach.

The question is a different one: who should know how an order can be created or changed? Today, my answer is: the order itself.

## The order that accepts anything

```csharp
public class Order
{
    public List<OrderItem> Items { get; set; } = new();
    public OrderStatus Status { get; set; }
}
```

This class holds data, but it knows nothing about it. An order with no items is accepted. An order that has already shipped can become canceled with one line, anywhere in the code.

To prevent that, every part of the system that touches orders has to remember the rules. Over time, several parts of the code implement the same rule, and it only takes one of them to forget.

## The order that knows its own rules

```csharp
public class Order
{
    private readonly List<OrderItem> _items;

    public IReadOnlyCollection<OrderItem> Items
        => _items.AsReadOnly();
    public OrderStatus Status { get; private set; }

    public Order(IEnumerable<OrderItem> items)
    {
        _items = items.ToList();

        if (_items.Count == 0)
            throw new BusinessRuleException(
                "An order must have at least one item.");

        Status = OrderStatus.Open;
    }

    public void Cancel()
    {
        if (Status == OrderStatus.Shipped)
            throw new BusinessRuleException(
                "An order that has already shipped can't be canceled.");

        Status = OrderStatus.Canceled;
    }
}
```

By bringing this logic into the class, it becomes what we call a rich entity. Anyone who tries to create an invalid order is told right away, and the message is the same for everyone.

## “But I could validate it in the controller”

You could, and that also works, as long as the controller is the only way in.

The problem shows up when a job, a queue or another service also creates orders. They don’t go through the controller, so the validation doesn’t run. In the entity, the rule applies to anyone who creates or changes an order through it.

This doesn’t mean removing validation from the controller. It can still check whether the request arrived well formed. It’s the business rule that stays in the order.

## Do you need DDD for this?

No. Rich entities go very well with DDD, but I would use them even in a project without it.

To me, DDD is first of all a way of thinking about the business. It also describes code patterns, such as entities and aggregates, that serve this way of thinking well. But the principle behind the rich entity is simpler, and it has an old name.

> **Principle:** Encapsulation: whoever holds the data takes care of the rule.

## When I wouldn’t use it

When the rule was too simple and I was sure the system wouldn’t grow much. That certainty is hard to have.

What I would look at is how many places in the code interact with the class. I’d say two, three distinct places at most. With so few, you can still remember the rule in all of them. Beyond that, I prefer that the order itself takes care of it.

## This is how I think today

I prefer that the order knows its own rules, because that way nobody has to remember them on its behalf.
