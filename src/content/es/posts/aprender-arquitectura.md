---
traducaoDe: aprender-arquitetura
traduzidoEm: 2026-12-28
titulo: "Una idea para aprender arquitectura"
resumo: "Voy a intentar aprender como quien sigue una historia. Todavía no sé si funciona."
assuntos: [Arquitectura, Aprendizaje]
---

Estoy aprendiendo .NET. Mi base es JavaScript, TypeScript y Node: eso era lo que se usaba donde trabajaba antes, y donde estoy hoy se usa .NET.

Para aprender, hago la [Biblioteca](/es/proyectos/biblioteca) con Claude Code. El proyecto se cuenta como una historia: algo pasa en la biblioteca, eso crea un problema, y el problema pide una decisión. Las herramientas solo entran cuando la historia las pide.

## La idea

Hoy, en el trabajo, tomo decisiones de system design y de arquitectura de software. Pensé en estudiar como quien sigue una historia, porque creo que eso puede ayudarme a consolidar el razonamiento, a evaluar el momento de la aplicación y a ver cómo evoluciona con el tiempo.

Creo que así trabaja, en la práctica, quien es eficiente: cumple los requisitos actuales, pero siempre mirando hacia el futuro de la aplicación. Es aplicar ingeniería y arquitectura de software en la medida justa, con calidad y sin overengineering.

## Cómo se divide la historia

El proyecto no crece de una sola vez. La historia tiene 20 capítulos, y cada uno sigue el mismo camino:

1. **Algo pasa en la biblioteca.** En el capítulo 6, por ejemplo, dos bibliotecarios prestan el último ejemplar del mismo libro.
2. **Eso muestra un problema.** El sistema aceptó los dos préstamos, pero solo había un libro.
3. **El problema pide una decisión.** Se comparan las opciones, y la elección queda registrada, con el motivo, en un archivo corto junto al código. Ese registro se conoce como ADR.
4. **Solo entonces viene el código.**

Al final, la etapa se marca en git con un tag, como `cap-06-concorrencia-otimista`. El tag guarda cómo estaba el código en ese punto. Así se puede volver a cualquier capítulo, y comparar dos tags seguidos muestra solo lo que cambió esa decisión.

## Por qué me detuve en el capítulo 13

También uso Claude Code con el estilo de respuesta Learning, porque el objetivo es aprender, y no solo ver el código listo. Aun así, el código ya llegó al capítulo 13, que divide la aplicación en módulos, y mi comprensión todavía no ha llegado hasta ahí. Por eso le pedí a Claude Code que parara.

Ahora voy a volver a los capítulos. No sé si va a funcionar, pero creo que puede funcionar, y voy a intentarlo. Después cuento aquí cómo va y qué opino.
