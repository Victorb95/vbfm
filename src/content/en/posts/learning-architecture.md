---
traducaoDe: aprender-arquitetura
traduzidoEm: 2026-12-28
titulo: "An idea for learning architecture"
resumo: "I’m going to try learning the way you follow a story. I don’t know yet if it works."
assuntos: [Architecture, Learning]
---

I’m learning .NET. My background is JavaScript, TypeScript and Node: that’s what we used where I worked before, and where I am today we use .NET.

To learn it, I’m building the [Library](/en/projects/library) with Claude Code. The project is told as a story: something happens at the library, that creates a problem, and the problem calls for a decision. Tools only come in when the story asks for them.

## The idea

Today, at work, I make system design and software architecture decisions. I thought of studying the way you follow a story, because I think it can help me consolidate my reasoning, assess the moment the application is in and see how it evolves over time.

I believe that’s how efficient people work in practice: they meet the current requirements, but always with an eye on the future of the application. It’s applying engineering and software architecture in the right measure, with quality and without overengineering.

## How the story is divided

The project doesn’t grow all at once. The story has 20 chapters, and each one follows the same path:

1. **Something happens at the library.** In chapter 6, for example, two librarians lend the last copy of the same book.
2. **That reveals a problem.** The system accepted both loans, but there was only one book.
3. **The problem calls for a decision.** The options are compared, and the choice is recorded, with the reason, in a short file next to the code. This record is known as an ADR.
4. **Only then comes the code.**

At the end, the step is marked in git with a tag, such as `cap-06-concorrencia-otimista`. The tag keeps the code as it was at that point. With that, you can go back to any chapter, and comparing two consecutive tags shows only what that decision changed.

## Why I stopped at chapter 13

I also use Claude Code with the Learning output style, because the goal is to learn, and not just to see the finished code. Even so, the code has already reached chapter 13, which splits the application into modules, and my understanding hasn’t gotten there yet. That’s why I asked Claude Code to stop.

Now I’m going back through the chapters. I don’t know if it will work, but I think it can, and I’m going to try. Later I’ll tell you here how it’s going and what I think of it.
