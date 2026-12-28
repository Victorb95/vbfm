---
traducaoDe: biblioteca
traduzidoEm: 2026-12-28
titulo: "Library"
resumo: "A library system in .NET, still under construction, that grows one problem at a time."
pergunta: "How do you know you’ve understood something an AI helped you build?"
---

The Library is an API for registering books and managing loans. I’m building it with Claude Code, to learn .NET.

## How it’s built

The project is told as a story, in chapters. Each chapter starts with a problem, goes through the options and ends in a decision recorded next to the code. I explained why in [An idea for learning architecture](/en/posts/learning-architecture).

These are the chapters that already have code:

| # | What happened | What was decided |
|---|---|---|
| 1 | “We need a catalog” | Build a small API, with the books in memory |
| 2 | “Someone registered a book with quantity -50” | Make the book itself refuse invalid values, as a [rich entity](/en/posts/rich-entity) |
| 3 | “The service became a data dump” | Separate what stores the data from what coordinates the work |
| 4 | “I restarted the server and lost everything” | Store the data in a database |
| 5 | “Readers want to borrow books” | Save the loan and the copy going out together: either both or neither |
| 6 | “Two librarians lent the last copy” | Check whether someone changed the book before saving |
| 7 | “Anyone can delete books” | Require login and define what each role can do |
| 8 | “A reader changed the number in the URL and saw someone else’s loan” | Check whose loan it is and replace the number with a code that is hard to guess |
| 9 | “Something failed and nobody knows what” | Handle errors in a single place and log what happened |
| 10 | “I’m afraid to touch it and break it” | Write automated tests for the rules and the API |
| 11 | “It works on my machine” | Run it with Docker, using the same kind of database everywhere |
| 12 | “The notification email went down and took the loan with it” | Send the email in the background |
| 13 | “Loans touches the catalog tables directly” | Split the application into modules that only talk through contracts |

## Where it stands

The code has reached chapter 13 of 20. The next step in the plan is to split the catalog into its own service. Before that, I’m going back through the chapters to better understand each decision.

## Writing about these decisions

- [Rich entity: who should know the rules of an order?](/en/posts/rich-entity)
