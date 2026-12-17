#overview

> The features MathStruct's site engine should get, in one list: what each is for, where it was
> asked for, what it costs, and how far it is. A feature is added here when Daniel, a
> specification, a problem or a measurement asks for it, and moved to "done" with the commit that
> implemented it. The rows are in one note per section; this note holds the conventions, the
> dependency graph and the proposed order. Priorities are proposals until Daniel sets them.

> Sources: original to this repository; [[Q-ADR-0003 Rebuild the engine on Astro]], [[Q-SPEC-001 What a Site Relies On]], [[QP-001 Every page downloads every feature]].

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

Further sections are added for the improvements Daniel lists (asked for 2026-12-17, list not yet
given).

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

## Proposed order

A1–A4 are done ([[Baseline 2026-12-17]], [[Engine Skeleton 2026-12-17]],
[[Markdown Pipeline 2026-12-17]]). Next A5–A7, which can go beside each other (A5 first: tag and
folder pages are all that the comparison still misses besides attachments); A10 and A15 can start
now. Section B only if the switch is far off: B2 is the cheapest and helps the sites fix
their links now. A14 (this vault as a site) can be done any time with the current engine.
