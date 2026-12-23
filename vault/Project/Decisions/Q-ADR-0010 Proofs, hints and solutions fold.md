#design

> **Status: proposed (2026-12-23, Claude).** Implemented on the branch as written here. Related: [[Backlog C Site Improvements]] (C2, C18), [[Q-ADR-0009 Theorems are callouts with an id]], [[Q-ADR-0002 Static, small and not bound to Obsidian]].

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, C2, as the backlog has it); the notes of the CT-ML Wiki, Lenticulum.jl and wiki-template as of 2026-12-23, counted with `grep`.

## Context

C2 asks for proofs, hints and solutions as `<details>`, and an exercise format for the wikis. What the notes do today:

- **Proofs.** The CT-ML Wiki has 30 paragraphs that begin with an italic *Proof* (most "*Proof.*", some "*Proof of (1).*", "*Proof (meets).*",
  "*Proof sketch.*"), and 8 inside a paragraph. Lenticulum.jl has at least 11, some in the theorem's quote. Many end with a $\blacksquare$ of their own.
- **Exercises.** The CT-ML Wiki has 461, each under a heading `## Exercise 3.9` in a note for each chapter, and 461 solutions
  under headings in a second note. 1,450 links go to the exercises' headings and 922 to the solutions'. Other sites link to them too (wiki-template).
- **Hints** are words in the text; there are few. wiki-template has one answer that folds, `> [!answer]- Work it out`.
- `> [!proof]-` folds already, as any callout with a sign does, in a box with a pencil. `[!hint]` was another name of `[!tip]`; no note uses it.

## Options

**How one is written**

1. A callout, as theorems are (Q-ADR-0009). The parser, ids, links and embeds are there.
2. `<details>` in the note: works today, but Markdown in it needs blank lines, and it has no id, name or language.

**Whether it is open at first**

1. All closed. Shortest page, but a proof is part of the text, and what is closed is not printed.
2. Proofs open, hints and solutions closed.

**Where a solution stands**

1. In the quote of its exercise, after it, or in another note: the writer's choice.
2. Only one of these, checked by the build. The wiki's 922 links would have to change first.

## Decision

Proposed: the first way of writing, proofs open, the place left to the writer.

### §1 Proofs, hints and solutions

```markdown
> [!proof] of (1)
> Let $m$ …

^proof-1
```

1. The kinds: `proof`, `hint`, `solution`. The title follows the word as written: "Proof of (1)", "Solution 3.9".
2. A proof is open, a hint or a solution closed. `-` after the brackets closes it, `+` opens it.
3. A link to its id reads "Proof of (1) in *Note*", and opens it.
4. No sign is added at a proof's end; the notes write their own.
5. `answer` stays an ordinary callout.

### §2 Exercises

```markdown
> [!exercise] 3.9
> Check that $\mathrm{Free}(G)$ satisfies unitality and associativity.
>
> > [!hint]
> > What is a path of length 0?
>
> > [!solution]
> > Define a path as …

^exercise-39
```

1. `exercise` is one more kind of Q-ADR-0009: the name, the written number, the id and the links are as there.
2. Exercises have a count of their own through the note. A single one is not numbered.
3. With `^exercise-39` the exercise keeps the address that the heading `## Exercise 3.9` had, so links to the heading still arrive.
4. An exercise under a heading may keep it, with a `[!solution]` after its text. Long lists should: only headings are in the table of contents.

### §3 Not in C2

1. The notes. The wiki's two notes for each chapter work as they are; whether solutions move to their exercises is Daniel's choice.
2. Printing what is closed: C18.

## Consequences

- No script. A page with one of these loads the stylesheet of the theorems, which grows by about 50 bytes compressed.
- `[!hint]` is no longer a tip.
- A callout within a callout has its title line kept apart from its text, as one at the top level had already.
- A page with its solutions is larger than one with links to them: chapter 3 of the 7 Sketches exercises, 17 KB before and 27 KB with all 38, compressed.
- Closed solutions are in the search, and may be in a page's description.

Not checked: how these look in Moonkale and on GitHub, a quote within a quote above all; browsers other than Chromium.
