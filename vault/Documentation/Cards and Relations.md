---
description: Short texts with an id, relations between notes that have a type, pages side by side, and reading paths.
edges:
  - to: "[[Flashcards and Decks]]"
    type: contrasts
    note: "a flashcard asks, a card tells"
---

A link says that two notes have to do with each other. What is on this page says how.

## Cards

A card is a text too short for a page: a definition, a fact. It is a file that ends in `.card`:

```markdown
---
id: 3f0c6a52-8d14-4b7e-9a35-1c2e5b8f7d60
title: Monoid
tags: [algebra]
edges:
  - { to: "[[Category]]", type: example, note: "one with a single object" }
---

A set with an associative multiplication and a unit.
```

It can be linked to by its title, `[[Monoid]]`: [[Monoid]]. It is shown in the list of its first tag, and the page `cards` has all of them. A `card` fence shows it in a note; two names in one fence show both, and how they relate:

````markdown
```card
[[Monoid]]
[[Category]]
```
````

```card
[[Monoid]]
[[Category]]
```

The `id` is what a card is known by, so its title and its file can change. You need not think of one: write the card without it, and from the engine's checkout run

```sh
mathstruct/format-cards.sh ../my-notes/notes
```

It gives an id to each card that has none. Until then a card is left out, and the build says so. With `page: true` a card is a page like a note.

## Edges

A card or a note names its relations in the frontmatter:

```yaml
edges:
  - to: "[[Functor]]"
    type: generalizes
    note: "keeps more of the structure"
  - { to: "[[Category]]", type: requires }
```

Both ends show the edge, each in its own direction: "Requires" here is "Required by" there. These types have such names, in each language of the interface:

`generalizes`, `specializes`, `contrasts`, `equivalent`, `example`, `requires`, `proves`, `implements`, `formalizes`, `defined-by`, and `related`, which is meant if there is none.

Any other word can be a type, and is shown as it is written. An edge is a link also for the graph and the backlinks; the graph shows its direction, unless its type reads the same both ways, as *Contrasts with* does.

## Split pages

With `layout: split` in its frontmatter a page has what it has edges with beside it, to be opened there. The option `split: true` does so for every page that has some, and `layout: plain` takes one out.

## Two pages side by side

`compare: ["[[Functor]]"]` in the frontmatter of *Category* makes a page with the two beside each other. An edge of the type `contrasts` does the same: this note has one to [[Flashcards and Decks]].

## Reading paths

A note can put others in an order:

```yaml
path: ["[[Set]]", "[[Function]]", "[[Category]]"]
```

It lists them, and each of them leads to the one before and after. A note can have several paths, by name:

```yaml
path:
  For algebraists: ["[[Monoid]]", "[[Category]]"]
  For topologists: ["[[Space]]", "[[Category]]"]
```
