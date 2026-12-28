---
description: Numbered statements, proofs that fold, exercises with hints, and links that name what they lead to.
---

## Statements

A callout with the statement's kind, its name, and an id on a line of its own after it:

```markdown
> [!theorem] Cantor
> No set $X$ maps onto its power set $\mathcal{P}(X)$.

^thm-cantor

> [!corollary]
> There is no largest cardinal.
```

> [!theorem] Cantor
> No set $X$ maps onto its power set $\mathcal{P}(X)$.

^thm-cantor

> [!corollary]
> There is no largest cardinal.

| kind | number |
|---|---|
| `theorem`, `lemma`, `proposition`, `corollary`, `conjecture` | one count for all of them through the note |
| `exercise` | a count of its own |
| `definition`, `example`, `remark` | none; they go by their name |

- A note with only one numbered statement does not number it.
- A number before the name is kept as it is, and left out of the count: `> [!theorem] 6.58 (Frobenius)`. Use it for the numbers of a book.
- The name and the id can be left out. Only a statement with an id can be linked to.

## Links to a statement

```markdown
By [[#^thm-cantor]], …
From another note: [[Theorems, Proofs and Exercises#^thm-cantor]].
```

By [[#^thm-cantor]], … The number and the name are filled in by the build, also in links from other notes, where the note's title is added. If a statement gets another number, every link to it says so. A mouse on the link shows the statement.

## Proofs, hints and solutions

They fold. A proof is open at first, a hint and a solution are closed; `-` and `+` after the brackets say otherwise.

```markdown
> [!proof]
> Let $f \colon X \to \mathcal{P}(X)$ and $D = \{x \mid x \notin f(x)\}$. If $D = f(d)$, then
> $d \in D$ exactly if $d \notin D$. $\blacksquare$
```

> [!proof]
> Let $f \colon X \to \mathcal{P}(X)$ and $D = \{x \mid x \notin f(x)\}$. If $D = f(d)$, then
> $d \in D$ exactly if $d \notin D$. $\blacksquare$

What follows the bracket stands behind the word: `> [!proof] of (1)`. The sign at a proof's end is yours to write.

## Exercises

Hints and solutions can stand in the exercise, as quotes in its quote:

```markdown
> [!exercise] Fixed points
> Which $f \colon X \to \mathcal{P}(X)$ have $D = X$?
>
> > [!hint]
> > When is no $x$ in $f(x)$?
>
> > [!solution]
> > Those with $x \notin f(x)$ for all $x$, for example $f(x) = \emptyset$.

^ex-fixed
```

> [!exercise] Fixed points
> Which $f \colon X \to \mathcal{P}(X)$ have $D = X$?
>
> > [!hint]
> > When is no $x$ in $f(x)$?
>
> > [!solution]
> > Those with $x \notin f(x)$ for all $x$, for example $f(x) = \emptyset$.

^ex-fixed

A long list of exercises is easier to find one's way in with a heading for each and the `[!solution]` below it, since only headings are in the table of contents.

A learner can be asked exercises and theorems like flashcards: [[Flashcards and Decks#What else can be asked]].
