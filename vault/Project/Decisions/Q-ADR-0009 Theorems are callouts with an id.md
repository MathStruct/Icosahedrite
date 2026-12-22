#design

> **Status: proposed (2026-12-22, Claude).** Related: [[Backlog C Site Improvements]] (C1), [[Q-SPEC-002 The Two Passes and the Index]] (its open question on numbers in embeds), [[Q-ADR-0002 Static, small and not bound to Obsidian]].

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, theorem environments); the six sites' notes as of 2026-12-22, counted with `git grep`; the engine and Moonkale's `packages/code-view/src/native_markdown_callouts.rs`.

## Context

C1 gives theorems, lemmas and definitions a number, and makes a link to one read "Theorem 3 (Yoneda) in *Categories*". The
specification writes them `:::theorem` and links them `[[note#thm:yoneda]]`. What the notes do today:

| | CT-ML Wiki | Lenticulum.jl |
|---|---|---|
| paragraphs that begin with a bold **Theorem**, **Proposition**, **Lemma** or **Corollary** | 69 in 57 notes, 47 of them with only one | 11 |
| of these with a number | 44, mostly the source's ("Theorem 6.58" of *7 Sketches*) | 8, counted through the note by hand: Lemma 1, Lemma 2, Proposition 3, Theorem 4 |
| in a `>` quote | 25 | 11 |
| definitions so written | 1 | 5, all by name, none numbered |

- No note uses `:::`, a theorem callout, or a `thm:` link. The other four sites have no such theorems.
- Lenticulum.jl has 422 links to blocks by id (`[[Bibliography#^kaess2012isam2]]`), so that kind of link is familiar and works.
- Moonkale draws callouts of any kind in its preview, if the brackets hold letters, digits, `-` and `_` only. It has nothing for `:::`; there and on GitHub the colons stand in the text.
- The engine drops the colon of `#thm:yoneda` today, as from every heading's anchor.
- No note names a Lean declaration (`Mathlib.…`).

## Options

**How a theorem is written**

1. `:::theorem[Yoneda]{#thm:yoneda}` … `:::`, as specified. It can hold anything, and is known from other tools. It needs a new parser here and in Moonkale, and is raw text wherever that is missing.
2. A callout, `> [!theorem] Yoneda`, with a block id. The parser, the link and the embed exist, and Moonkale and GitHub show a readable quote. Each line needs its `>`.
3. The bold paragraphs of today, recognised as they are. No note changes, but outside a quote nothing says where the theorem ends, and any paragraph beginning with a bold "Example" would become one.

**What the number is**

1. One count for all kinds through the note, as in Lenticulum.jl.
2. A count for each kind: "Lemma 1" and "Theorem 1" in one note.
3. With the section, "3.2", as in the specification's example. Headings have no numbers on the sites, so the 3 would refer to nothing a reader sees.

## Decision

Proposed; Daniel decides.

### §1 Writing one

```markdown
> [!theorem] Yoneda
> For every functor $F$ …

^thm-yoneda

> [!proposition] 6.58 (Frobenius monoids)
> …
```

1. The kinds: `theorem`, `lemma`, `proposition`, `corollary`, `conjecture`, `definition`, `example`, `remark`.
2. The title is the name. A number before it is the source's and is shown as written. A name that begins with a number goes in brackets: `(5 lemma)`.
3. The id is any block id and is needed only to link to it. `thm-`, `lem-`, `def-` are a custom, not a rule.
4. It is shown as "**Theorem 3 (Yoneda).**" before its text, without a callout's icon.

### §2 Numbers

1. Theorems, lemmas, propositions, corollaries and conjectures share one count through the note.
2. A note with only one of them does not number it: "Theorem (Yoneda)".
3. Definitions, examples and remarks go by their name, and have a number only if one is written.
4. A written number is left out of the count.

### §3 Links

1. `[[Categories#^thm-yoneda]]` reads "Theorem 3 (Yoneda) in *Categories*"; within the note, `[[#^thm-yoneda]]` reads "Theorem 3 (Yoneda)". A link with a text of its own keeps it. Pass 2 fills it in, so a number that changes is right everywhere.
2. An embedded theorem keeps the number it has in its own note, with the link to it, so that one theorem has one number.
3. An id used twice in a note, or a link to an id that does not exist, is a warning of the build.

### §4 Not in C1

1. Proofs: folding is C2's.
2. The Lean badge (`formalized:`): no note would use it yet, and it needs a choice of the page it links to. It moves to a row of its own.
3. Turning the bold paragraphs of today into callouts: a commit in each of the two sites afterwards, read by Daniel. Until then they look as they do now.

## Consequences

- No script; some CSS on the pages with a theorem.
- Adding a theorem renumbers those after it. Links follow; a number typed by hand in the text does not.
- Adding a second theorem to a note gives the first its number (§2.2).
- The index gets a field: the theorems of each note by id, with kind, number and name ([[Q-SPEC-002 The Two Passes and the Index]] §4). The words around a link (C6) are taken in pass 1, so they need the filled-in text too.
- `:::` can be added later as another way to write the same thing, if a theorem has to hold what a quote cannot.

Not checked: how Moonkale and GitHub look with such a callout, beyond reading Moonkale's code; ModularEIT.jl, mage-game and FiniteFields.
