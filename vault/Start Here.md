#overview

> How this vault is organised and the conventions every note follows. The vault records the
> project around MathStruct's site engine: where the work stands, what was decided, what is
> broken, what the engine promises to the sites, and what is planned.

> Sources: original to this repository; modelled on the Lenticulum.jl vault.

## What lives where

| where | what |
|---|---|
| `Documentation/` | [[Documentation/index\|Documentation]]: how to use the engine, for people who do not know this project; `macros.tex`, `bibliography.bib` and `decks/` are its examples |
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

**The documentation** is for readers: its notes have a `description` in the frontmatter instead of the tag line, summary and sources. It says what the engine does today, not why or since when. A change to what a user of the engine writes, sees or sets changes it in the same commit; `engine/test/documentation.test.ts` fails if an option is missing.

Every note but those in `Documentation/` opens the same way:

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
