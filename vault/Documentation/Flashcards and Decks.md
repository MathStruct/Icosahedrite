---
description: Questions in a note that a learner can be asked, decks of them, and the way to Anki.
---

## Flashcards

A card with a title asks the title, and the text is the answer. One without asks what is marked, each gap on its own:

```markdown
> [!flashcard] What does a functor preserve?
> Identities and composition.

^card-functor

> [!flashcard]
> A left adjoint preserves ==colimits==, a right adjoint ==limits==.

^card-adjoint
```

> [!flashcard] What does a functor preserve?
> Identities and composition.

^card-functor

> [!flashcard]
> A left adjoint preserves ==colimits==, a right adjoint ==limits==.

^card-adjoint

- A card needs an id, `^card-functor`. A learner's history hangs on it, so do not change it.
- A gap within a formula is `\cloze{…}`: `$F(g \circ f) = \cloze{F(g) \circ F(f)}$`. Not in Typst's.
- Add gaps at the end: they are counted in their order.
- A `> > [!hint]` in the card is its hint.

A card can also be a small program, which asks with other numbers each time: [[Program Cards]].

## What else can be asked

Exercises, theorems and definitions, if the note says so in its frontmatter:

```yaml
items: [exercise, theorem, definition]
```

| kind | asked | answer |
|---|---|---|
| exercise | its text | its solution |
| theorem, lemma, proposition, corollary | the statement | the proof |
| the same without a proof | the name | the statement |
| definition | the name | the definition |

Each needs an id; the build lists those without one. For exercises and proofs a learner may say "don't know, keep it hidden". `hidden: true` or `false` in the frontmatter decides that for the whole note.

## Decks

A deck is a list, `decks/<name>.yaml` in the notes' folder. The name has lower-case letters, digits and `-`.

```yaml
title: First steps
description: Two cards from the documentation.
items:
  - Flashcards and Decks#^card-functor
  - Flashcards and Decks#^card-adjoint
```

An entry without `#^…` is a note, for all that can be asked from it. A full address, `https://…`, is a card of another site.

## Where they are learned

- **On the page** a card with a title opens at a click. Nothing is kept.
- **In Anki:** each deck is published as a text file, `static/anki/<name>.txt`, to be imported there. A later import changes the cards and keeps their dates.
- **In MathStruct's learning app**, [learning.mathstruct.org](https://learning.mathstruct.org), for the sites that it offers.
- **In a program of your own:** a site with cards publishes `static/items.json` and `static/decks.json`. [[Q-SPEC-003 Items, Decks and Events]] has the format.
