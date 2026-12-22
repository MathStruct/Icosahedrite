#overview

> Section D of the [[Feature Backlog]]: cards, a second kind of entity addressed by a stable id
> with typed edges between them, and a two-pane layout whose right pane shows the cards related to
> the article. Turns the vault's untyped link graph into a typed one. Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*,
> section D; row ids follow it, D7 is its comparison route); [[Q-ADR-0002 Static, small and not bound to Obsidian]].

## The design the rows implement

Three kinds of entity share one graph built in pass 1 ([[Q-SPEC-002 The Two Passes and the Index]]):
**pages** (addressed by location, Markdown), **cards** (addressed by a UUID, `.card` files),
**symbols** (addressed by fully qualified name, [[Backlog E Code and Markdown]]).

A card is YAML frontmatter and a Markdown body; edges stay in the frontmatter, so no prose or code
fence is mistaken for one:

```markdown
---
id: 3f9a1c2e-7b4d-4e9a-8c1f-2a3b4c5d6e7f
title: Functor preserves composition
tags: [category-theory, functor]
page: false
edges:
  - to: 8c1d4e5f-1a2b-4c3d-9e8f-7a6b5c4d3e2f # monad
    type: generalizes
    note: "preserves even more structure"
  - to: a02b9c8d-3e4f-4a5b-8c7d-6e5f4a3b2c1d # natural-transformation
    type: contrasts
---
A functor $F : \mathcal{C} \to \mathcal{D}$ preserves identities and composition.
```

- Cards get identity, pages get location: a card can be renamed or moved without breaking a
  reference.
- A formatter turns `to: "[[monad]]"` into the UUID with the title as a trailing comment, so diffs
  stay readable.
- Pages may declare `edges:` too, so the typed graph is useful before any note becomes a card.
- Cards are not pages by default (no feed or search fragmentation): `cards/<tag>` index pages list
  them, Pagefind indexes them under their id; `page: true` promotes a card to a page.
- Incoming edges are grouped by type ("referenced by 3 cards as an example of").
- The split frame is CSS (two columns, order by `layout: side-right`), printable without JS; one
  draggable divider (~30 lines, desktop only) sets `flex-basis` and stores one ratio per path in
  `localStorage`. Tabs, tear-out windows, docking and libraries (Dockview, Golden Layout) are
  deferred (D6).
- Open configuration: the default right pane per site (per page overridable), the default ratio,
  independently scrolling panes.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| D1 | `.card` content collection, the YAML edge parser (on cards and pages), the alias-to-UUID formatter, the typed-edge graph as lazily loaded JSON written in pass 1; `cards/<tag>` index pages; `page: true` promotion | planned | — | medium | none; the graph JSON only where loaded | the typed graph every other D row reads; a graph format for Moonkale |
| D4 | The split frame: two panes by CSS, the draggable divider | planned | — | medium | ~1 KB, lazy (expectation) | the frame the card rail and comparisons use |
| D2 | Cards and relationships embedded in Markdown (```` ```card <id> ``` ````): a bordered box with content, tags and typed edge links; an embedded relationship shown by its type ("contrasts with", "generalizes") | planned | D1 | medium | none (static HTML) | cards read in place |
| D3 | Typed edges used by the graph, search and backlinks (backlinks grouped by edge type) | planned | D1 | medium | about none: replaces untyped data | the types visible where links are |
| D5 | The card rail: the article left, related cards right, grouped by edge type (examples, contrasts, generalizations), collapsed to title and tags and opened in place; optional scroll sync marks the cards of the paragraph in view (`IntersectionObserver`) | planned | D4, D1 | medium | static HTML; ~1 KB for scroll sync (expectation) | the payoff of cards and the split frame |
| D7 | Two articles side by side as a route (`/compare/a/b`) in the split frame: pairs declared in frontmatter, written `[[a]] vs [[b]]`, or generated from `contrasts` edges; the same note from two branches (with C20); ad-hoc pairs fetched on demand (~2 KB) | proposed | D4, D1 | low | none for static pairs; ~2 KB when an ad-hoc comparison opens | definition against generalization, Julia against Lean, translations, draft against `main` |
| D6 | Several panes in a VS Code-like arrangement | proposed | D4 | low | 30–50 KB library, lazy, or ~4 KB custom (expectation) | deferred: only if D4 and D5 prove too little |
