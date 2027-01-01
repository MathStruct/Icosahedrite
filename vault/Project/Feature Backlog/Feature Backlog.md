#overview

> The features MathStruct's site engine should get, in one list: what each is for, where it was
> asked for, what it costs, and how far it is. A feature is added here when Daniel, a
> specification, a problem or a measurement asks for it, and moved to "done" with the commit that
> implemented it. The rows are in one note per section; this note holds the conventions, the
> dependency graph and the proposed order. Priorities are proposals until Daniel sets them.

> Sources: original to this repository; [[Q-ADR-0003 Rebuild the engine on Astro]], [[Q-SPEC-001 What a Site Relies On]], [[QP-001 Every page downloads every feature]]; Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, sections C–E and the phases).
> Daniel, 2027-01-01 (the two reviews of Icosahedrite).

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
| E | [[Backlog E Code and Markdown]] | code symbols as the third entity: symbol index, anchored includes, symbols in the graph, Documenter.jl and its counterpart for Lean, statements and their formalizations |
| F | [[Backlog F Flashcards]] | flashcards in the notes (front and back, gaps, small programs), decks as files, an app apart from the websites that works offline ([[Flashcards and Learning Data]]) |
| G | [[Backlog G Open to Everyone]] | the engine for people outside MathStruct ([[Q-ADR-0020 One engine for everyone with a MathStruct preset]]) |

Done rows: [[Backlog Done 2026-12]] (one note per month, newest first).

**Keeping it current.** A new row goes into its section's note with the next free number of that
section. A row that is done is removed from its section's note and written, with its id, at the top
of the current month's done note under the day's heading. If the row is in the dependency graph
below, mark it done there or remove it.

## What depends on what

G4 is put off. G5 and C29 (2026-12-28) needed nothing open.

E12 (2026-12-28) can start; E13 waits for the first `.sph` files, Moonkale's B-121 ([[Backlog E Code and Markdown]]).

## The two reviews of 2027-01-01

These are proposals. The earlier phases below keep their original scope.

- [[Backlog A Astro Rebuild]] has the checks across sites (A17), then tags (A18). The checkout name (A19) can change independently.
- [[Backlog D Cards and the Split Layout]] has shared tests (D18) before reference resolution (D19). Statements (D8) can start independently. D9, D10, D12, D16 and D17 build on it. D10 supplies D11 and D15. D12 supplies D13 and D14.
- [[Backlog E Code and Markdown]] can start E15 to E17 now. E18 and E20 need D8 and E15. E19 needs D8.
- [[Backlog C Site Improvements]] has notation (C34, after D8), ways to read a page (C35) and measurements (C36) before trying C37 and C38.

Start the integration with [Moonkale PR #193](https://github.com/MathStruct/Moonkale/pull/193)
at D18 and WP-86. Use the same Lenticulum example for D19 and WP-87, then for D8 and E15.
[[Backlog D Cards and the Split Layout]] maps the remaining work on both sides.
Use D12 to show where evidence is missing. A17 and C36 can run independently. The costs are expectations with
each feature enabled. A separate export takes space on the host but costs a reader nothing
until requested. Check that an ordinary page on a site that leaves the feature off gains no
requests, scripts or styles.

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
| 1 parity | (C10, C11 and C13 are done) | the sites build with the engine; `tools/parity.ts compare` green in CI |
| 2 index and math | (all done; the fonts are cut by C17) | shared macros, theorems, one index in two passes |
| 3 typed graph and split layout | (all done) | cards and page edges, split frame, card rail, branch previews and comparisons |
| 4 code | (all done; E12 and E13, asked for later, are open) | symbol index both ways, anchored includes, symbols in the graph |
| 5 polish and deferred | (all done) | pages beside the page, Documenter.jl replaced, names and statements linked to their code |

C24 to C27 (2026-12-26) come from the review of Quartz 5 ([[Quartz 5 Reviewed]]) and had no phase; all are done.

Section F (2026-12-23) has no phase yet; its decisions are accepted (Q-ADR-0011 to Q-ADR-0013), F1–F6 and F8–F11 are done. F7 waits for what the web app proves unable to do.

Daniel's highest by impact per byte: C1, C6, C10, C19 and C21, all done. C3 and C21 needed nothing open and
could start beside phase 1. C16 is done with A8 (prefetching, no client router), and C19 builds on
A8's link previews.
