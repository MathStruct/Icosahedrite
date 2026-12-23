#overview

> How this vault is organised and the conventions every note follows. The vault records the
> project around MathStruct's site engine: where the work stands, what was decided, what is
> broken, what the engine promises to the sites, and what is planned.

> Sources: original to this repository; modelled on the Lenticulum.jl vault.

## What lives where

| where | what |
|---|---|
| `Project/Status.md` | [[Status]]: where the work stands, for the next session to start from |
| `Project/Decisions/` | decisions (`Q-ADR-nnnn`), indexed in [[Decisions]] |
| `Project/Options/` | options and recommendations before a decision, e.g. [[Flashcards and Learning Data]]; what is decided goes to an ADR |
| `Project/Problems/` | problems (`QP-nnn`), indexed in [[Problem Log]] |
| `Project/Specifications/` | contracts the sites rely on (`Q-SPEC-nnn`), indexed in [[Specifications]] |
| `Project/Feature Backlog/` | the [[Feature Backlog]]: an index and one note per section |
| `Project/Measurements/` | measurements of the sites, each named by its date, e.g. [[Baseline 2026-12-17]] |
| `templates/` | templates for the three record types above (not published) |

The `Q` prefix keeps these records apart from Lenticulum.jl's (`L-ADR`, `LP`), Sophia's
(`S-ADR`, `SP`) and Moonkale's (`P`). Ids are stable: if the engine is renamed
([[Q-ADR-0004 The engine's name]]), existing ids keep their prefix.

## Conventions

Every note opens the same way:

1. **a tag line**: one or more of `#overview`, `#design`, `#open-problem`, `#implementation`,
   `#measurement`, `#reference`;
2. **a summary** in a blockquote: the point of the note in two or three lines;
3. **a sources block**: `> Sources:` what the note is based on: files of this repository
   (`code:`), builds and measurements (`measured:`), conversations ("Daniel, 2026-12-17"), or
   "original to this repository".

**Claims and evidence.** A number in a note says how it was measured (the command, the site, the
date). A statement without one is labelled an expectation.

**Links.** Wikilinks resolve by note name. Display math, if any, has its `$$` fences on their own
lines.
