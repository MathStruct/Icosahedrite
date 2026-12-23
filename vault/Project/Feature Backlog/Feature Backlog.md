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
| B | [[Backlog B Bridge]] | dropped with Quartz (A13): fixes to the Quartz engine for the time until the sites switched |
| C | [[Backlog C Site Improvements]] | beyond parity: the two-pass build, theorem environments, macros, bibliography, contextual backlinks, popovers, dual-format math and diagrams, branch previews |
| D | [[Backlog D Cards and the Split Layout]] | cards with typed edges, the split frame, the card rail, comparisons |
| E | [[Backlog E Code and Markdown]] | code symbols as the third entity: symbol index, anchored includes, symbols in the graph, Documenter.jl |
| F | [[Backlog F Flashcards]] | flashcards in the notes (front and back, gaps, small programs), decks as files, an app apart from the websites that works offline ([[Flashcards and Learning Data]]) |

Done rows: [[Backlog Done 2026-12]] (one note per month, newest first).

**Keeping it current.** A new row goes into its section's note with the next free number of that
section. A row that is done is removed from its section's note and written, with its id, at the top
of the current month's done note under the day's heading. If the row is in the dependency graph
below, mark it done there or remove it.

## What depends on what

```mermaid
graph LR
  A12[A12 landing pages<br/>into the engine]
```

Sections C–F (A rows they need on the left; rows without dependencies left out):

```mermaid
graph LR
  C3[C3 macro<br/>preamble] --> C5[C5 symbol<br/>glossary]
  C12[C12 link<br/>health]
  C20[C20 branch<br/>previews]
  C12 --> C20
  D1 --> C10[C10 Pagefind<br/>facets]
  D1 --> D2[D2 card<br/>embeds]
  D1 --> D3[D3 typed<br/>backlinks]
  D1 --> D5[D5 card rail]
  D4[D4 split<br/>frame] --> D5
  E1 --> E3[E3 anchored<br/>includes]
  E1 --> E4[E4 symbols<br/>in graph]
  D1 --> E4
  F2[F2 decks] --> F3[F3 Anki<br/>export]
  F2 --> F4[F4 app<br/>core]
  F4 --> F5[F5 program<br/>cards]
  F4 --> F6[F6 offline<br/>app]
  F6 --> F7[F7 Tauri]
  F4 --> F8[F8 keep<br/>it hidden]
  D1 --> F9[F9 learning<br/>paths]
  F4 --> F9
  F2 --> F10[F10 in<br/>Moonkale]
```

## Proposed order

A1–A11 and A13–A15 are done ([[Baseline 2026-12-17]], [[Engine Skeleton 2026-12-17]],
[[Markdown Pipeline 2026-12-17]], [[List Pages 2026-12-18]], [[Feeds and Search 2026-12-21]],
[[Page Shell 2026-12-21]],
[[Client Features 2026-12-22]]). A11, the switch, is done ([[The Switch 2026-12-22]]). Quartz is
retired (A13), and section B went with it. C12 can start, and so can the rows that needed C22, the two-pass build.

Sections C–E follow Daniel's phases (2026-12-17); parity comes first, and content loading stays
apart from rendering (as in A7) so that cards and the index plug in as further content
collections and a pass, not as template rewrites.

| phase | rows | done when |
|---|---|---|
| 1 parity | C10, C11 (C13 is done) | the sites build with the engine; `tools/parity.ts compare` green in CI |
| 2 index and math | (C1, C2, C6 and C22 are done) C3–C5, C12, C17–C19, C21 | macros and glossary, popovers, dual-format math and diagrams with copy, subset fonts |
| 3 typed graph and split layout | D1 → D4 → D2, D3 → D5; C20 | cards and page edges, split frame, card rail, branch previews and comparisons |
| 4 code | E1 → E3 → E4 | symbol index both ways, anchored includes, symbols in the graph |
| 5 polish and deferred | C7–C9, C14, C15, D6, D7, E2, E5–E7 | co-citation, local graph SVG, previews, docking if needed, Documenter.jl replaced |

Section F (2026-12-23) has no phase yet; its decisions are accepted (Q-ADR-0011 to Q-ADR-0013), F1 is done, and F2 can start once its specification is accepted ([[Q-SPEC-003 Items, Decks and Events]]).

Daniel's highest by impact per byte: C1 and C6 (done), C10, C19, C21. C3 and C21 need nothing open and
could start beside phase 1. C16 is done with A8 (prefetching, no client router), and C19 builds on
A8's link previews.
