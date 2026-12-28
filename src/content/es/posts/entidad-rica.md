---
traducaoDe: entidade-rica
traduzidoEm: 2026-12-28
titulo: "Entidad rica: ¿quién debe conocer las reglas de un pedido?"
resumo: "Por qué prefiero que el pedido conozca sus propias reglas, con o sin DDD, y cuándo no lo haría así."
assuntos: [Modelado]
pergunta: "¿Has trabajado en un proyecto en el que esto estorbó más de lo que ayudó?"
---

Imagina un PR en el que la clase `Pedido` solo tiene `get` y `set`, y todas las reglas están en un `PedidoService`. ¿Funciona? Funciona. No hay un problema funcional con este enfoque.

La cuestión es otra: ¿quién debe saber cómo se puede crear o modificar un pedido? Hoy, mi respuesta es: el propio pedido.

## El pedido que acepta cualquier cosa

```csharp
public class Pedido
{
    public List<ItemPedido> Items { get; set; } = new();
    public EstadoPedido Estado { get; set; }
}
```

Esta clase guarda datos, pero no sabe nada sobre ellos. Se acepta un pedido sin ítems. Un pedido ya enviado puede pasar a cancelado con una línea, en cualquier lugar del código.

Para que eso no ocurra, cada parte del sistema que trabaja con pedidos tiene que recordar las reglas. Con el tiempo, varias partes del código implementan la misma regla, y basta con que una la olvide.

## El pedido que conoce sus propias reglas

```csharp
public class Pedido
{
    private readonly List<ItemPedido> _items;

    public IReadOnlyCollection<ItemPedido> Items
        => _items.AsReadOnly();
    public EstadoPedido Estado { get; private set; }

    public Pedido(IEnumerable<ItemPedido> items)
    {
        _items = items.ToList();

        if (_items.Count == 0)
            throw new ReglaDeNegocioException(
                "Un pedido debe tener al menos un ítem.");

        Estado = EstadoPedido.Abierto;
    }

    public void Cancelar()
    {
        if (Estado == EstadoPedido.Enviado)
            throw new ReglaDeNegocioException(
                "Un pedido ya enviado no se puede cancelar.");

        Estado = EstadoPedido.Cancelado;
    }
}
```

Al traer esta lógica a la clase, se convierte en lo que llamamos una entidad rica. Quien intente crear un pedido incorrecto recibe el aviso en el momento, y el aviso es el mismo para todos.

## “Pero podría validar en el controller”

Podrías, y eso también funciona, mientras el controller sea la única puerta de entrada.

El problema aparece cuando un job, una cola u otro servicio también crea pedidos. Ellos no pasan por el controller, así que la validación no se ejecuta. En la entidad, la regla vale para cualquiera que cree o modifique un pedido a través de ella.

Esto no significa quitar la validación del controller. Todavía puede comprobar si la solicitud llegó bien formada. Es la regla de negocio la que queda en el pedido.

## ¿Se necesita DDD para esto?

No. La entidad rica combina muy bien con DDD, pero yo la usaría incluso en un proyecto sin él.

Para mí, DDD es ante todo una forma de pensar en función del negocio. También describe patrones de código, como entidades y agregados, que encajan bien con esa forma de pensar. Pero el principio detrás de la entidad rica es más simple, y tiene un nombre antiguo.

> **Principio:** Encapsulamiento: quien guarda el dato cuida la regla.

## Cuándo no la usaría

Cuando la regla fuera demasiado simple y yo tuviera la certeza de que el sistema no crecería mucho. Esa certeza es difícil de tener.

Lo que miraría es cuántos puntos del código interactúan con la clase. Diría que dos, como máximo tres puntos distintos. Con tan pocos lugares, todavía se puede recordar la regla en todos. Si son más, prefiero que el propio pedido se encargue de ella.

## Así pienso hoy

Prefiero que el pedido conozca sus propias reglas, porque así nadie tiene que recordarlas por él.
