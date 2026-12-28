---
traducaoDe: biblioteca
traduzidoEm: 2026-12-28
titulo: "Biblioteca"
resumo: "Un sistema de biblioteca en .NET, todavía en construcción, que crece un problema a la vez."
pergunta: "¿Cómo sabes que entendiste algo que una IA te ayudó a hacer?"
---

La Biblioteca es una API para registrar libros y controlar préstamos. La hago con Claude Code, para aprender .NET.

## Cómo se construye

El proyecto se cuenta como una historia, en capítulos. Cada capítulo empieza con un problema, pasa por las opciones y termina en una decisión registrada junto al código. Expliqué por qué en [Una idea para aprender arquitectura](/es/posts/aprender-arquitectura).

Estos son los capítulos que ya tienen código:

| # | Qué pasó | Qué se decidió |
|---|---|---|
| 1 | “Necesitamos un catálogo” | Hacer una API pequeña, con los libros en memoria |
| 2 | “Registraron un libro con cantidad -50” | Hacer que el propio libro rechace valores inválidos, como una [entidad rica](/es/posts/entidad-rica) |
| 3 | “El service se volvió un depósito de datos” | Separar a quien guarda los datos de quien coordina el trabajo |
| 4 | “Reinicié el servidor y perdí todo” | Guardar los datos en una base de datos |
| 5 | “Los lectores quieren llevarse libros prestados” | Guardar juntos el préstamo y la salida del ejemplar: o los dos, o ninguno |
| 6 | “Dos bibliotecarios prestaron el último ejemplar” | Comprobar si alguien cambió el libro antes de guardar |
| 7 | “Cualquiera puede borrar libros” | Exigir login y definir qué puede hacer cada rol |
| 8 | “Un lector cambió el número en la URL y vio el préstamo de otra persona” | Comprobar de quién es el préstamo y cambiar el número por un código difícil de adivinar |
| 9 | “Dio error y nadie sabe qué fue” | Tratar los errores en un solo lugar y registrar lo que pasó |
| 10 | “Tengo miedo de tocarlo y romperlo” | Escribir pruebas automáticas de las reglas y de la API |
| 11 | “En mi máquina funciona” | Ejecutarlo con Docker, usando el mismo tipo de base de datos en todas partes |
| 12 | “El correo de aviso se cayó y tumbó el préstamo” | Enviar el correo en segundo plano |
| 13 | “Préstamos toca directamente las tablas del catálogo” | Dividir la aplicación en módulos, que solo se comunican por contratos |

## En qué punto está

El código llegó al capítulo 13 de 20. El próximo paso del plan es separar el catálogo en un servicio propio. Antes de eso, estoy volviendo a los capítulos para entender mejor cada decisión.

## Textos sobre estas decisiones

- [Entidad rica: ¿quién debe conocer las reglas de un pedido?](/es/posts/entidad-rica)
