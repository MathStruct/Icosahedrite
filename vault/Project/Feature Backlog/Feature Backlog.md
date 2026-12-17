#overview

> The features MathStruct's site engine should get, in one list: what each is for, where it was
> asked for, what it costs, and how far it is. A feature is added here when Daniel, a
> specification, a problem or a measurement asks for it, and moved to "done" with the commit that
> implemented it. The rows are in one note per section; this note holds the conventions, the
> dependency graph and the proposed order. Priorities are proposals until Daniel sets them.

> Sources: original to this repository; [[Q-ADR-0003 Rebuild the engine on Astro]], [[Q-SPEC-001 What a Site Relies On]], [[QP-001 Every page downloads every feature]]; Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, sections C–E and the phases).

Status: *planned* (specified or asked for, not started), *proposed* (an idea with a reason, no
specification), *partial*, *done*. Priority: **high**, **medium**, **low**.

**Ids and dependencies.** Every open row has an id: a section letter and a number. The column
*needs* names the rows that must be done first; a row with `—` can start now. Ids are stable: a
done row moves to the done note with its id, and a new row takes the next free number of its
section.

**Cost.** Every row says what it adds to a page's download, or that it adds nothing
([[Q-ADR-0002 Static, small and not bound to Obsidian]]).

## Sections

| id | section | what |
|---|---|---|
| A | [[Backlog A Astro Rebuild]] | the engine rebuilt on Astro, checked against the Quartz builds, and the sites switched one by one ([[Q-ADR-0003 Rebuild the engine on Astro]], accepted 2026-12-17) |
| B | [[Backlog B Bridge]] | fixes to the Quartz engine the sites run on until they switch; each superseded by an A row |
| C | [[Backlog C Site Improvements]] | beyond parity: the two-pass build, theorem environments, macros, bibliography, contextual backlinks, popovers, dual-format math and diagrams, branch previews |
| D | [[Backlog D Cards and the Split Layout]] | cards with typed edges, the split frame, the card rail, comparisons |
| E | [[Backlog E Code and Markdown]] | code symbols as the third entity: symbol index, anchored includes, symbols in the graph, Documenter.jl |

Done rows: [[Backlog Done 2026-12]] (one note per month, newest first).

**Keeping it current.** A new row goes into its section's note with the next free number of that
section. A row that is done is removed from its section's note and written, with its id, at the top
of the current month's done note under the day's heading. If the row is in the dependency graph
below, mark it done there or remove it.

## What depends on what

```mermaid
graph LR
  A5[A5 list pages<br/>and redirects]
  A6[A6 feeds<br/>and indexes]
  A7[A7 layout and<br/>components] --> A8[A8 client<br/>features]
  A15[A15 unresolved<br/>links]
  A5 --> A9[A9 site<br/>interface]
  A6 --> A9
  A8 --> A9
  A9 --> A11[A11 switch<br/>the sites]
  A10[A10 size<br/>budget in CI] --> A11
  A11 --> A12[A12 landing pages<br/>into the engine]
  A11 --> A13[A13 retire<br/>Quartz]
```

Sections C–E (A rows they need on the left; rows without dependencies left out):

```mermaid
graph LR
  C22[C22 two-pass<br/>build] --> C1[C1 theorems]
  C22 --> C4[C4 bibliography]
  C22 --> C6[C6 contextual<br/>backlinks]
  C22 --> C19[C19 popovers]
  C3[C3 macro<br/>preamble] --> C5[C5 symbol<br/>glossary]
  C22 --> C5
  A8[A8] --> C19
  A6[A6] --> C10[C10 Pagefind<br/>facets]
  A15[A15] --> C12[C12 link<br/>health]
  A10[A10] --> C13[C13 URL<br/>gate]
  A9[A9] --> C20[C20 branch<br/>previews]
  C12 --> C20
  C13 --> C20
  C22 --> D1[D1 cards and<br/>typed edges]
  D1 --> C10
  A7[A7] --> D4[D4 split<br/>frame]
  D1 --> D2[D2 card<br/>embeds]
  D1 --> D3[D3 typed<br/>backlinks]
  D1 --> D5[D5 card rail]
  D4 --> D5
  C22 --> E1[E1 symbol<br/>index]
  E1 --> E3[E3 anchored<br/>includes]
  E1 --> E4[E4 symbols<br/>in graph]
  D1 --> E4
```

## Proposed order

A1–A4 are done ([[Baseline 2026-12-17]], [[Engine Skeleton 2026-12-17]],
[[Markdown Pipeline 2026-12-17]]). Next A5–A7, which can go beside each other (A5 first: tag and
folder pages are all that the comparison still misses besides attachments); A10 and A15 can start
now. Section B only if the switch is far off: B2 is the cheapest and helps the sites fix
their links now. A14 (this vault as a site) can be done any time with the current engine.

Sections C–E follow Daniel's phases (2026-12-17); parity comes first, and content loading stays
apart from rendering during A5–A7 so that cards and the index plug in as further content
collections and a pass, not as template rewrites.

| phase | rows | done when |
|---|---|---|
| 1 parity | A5–A11, B (if worth it), C10, C11, C13 | the sites build with the engine; `tools/parity.ts compare` green in CI |
| 2 index and math | C22, C1–C6, C12, C17–C19, C21 | theorems across pages, macros and glossary, contextual backlinks, popovers, dual-format math and diagrams with copy, subset fonts |
| 3 typed graph and split layout | D1 → D4 → D2, D3 → D5; C20 | cards and page edges, split frame, card rail, branch previews and comparisons |
| 4 code | E1 → E3 → E4 | symbol index both ways, anchored includes, symbols in the graph |
| 5 polish and deferred | C7–C9, C14–C16, D6, D7, E2, E5–E7 | co-citation, local graph SVG, previews, docking if needed, Documenter.jl replaced |

Daniel's highest by impact per byte: C1, C6, C10, C19, C21. C2, C3 and C21 need nothing open and
could start beside phase 1; C16 and C19 touch A8's plan (client router, link previews) and are best
settled while A8 is designed.
