#overview

> Specifications of what MathStruct's site engine promises, numbered `Q-SPEC-nnn`. A
> specification states a contract precisely enough for tests and the parity harness to cite it by
> section. It starts as a `draft`, describing the engine as it is, and becomes `accepted` when
> Daniel accepts it; after that, changing it needs a decision ([[Decisions]]). Use the
> specification template (`vault/templates/Specification Template.md`).

> Sources: original to this repository.

| # | Specification | Status |
|---|---|---|
| [[Q-SPEC-001 What a Site Relies On]] | The interface between a site and the engine: the build entry point, the options, URLs, the markdown syntax in use, the emitted files, the client features, the size budget | draft (2026-12-17); §3 and §6 measured on the six sites |
| [[Q-SPEC-002 The Two Passes and the Index]] | How a build knows every note before it writes a page: the two passes, the index, how a feature joins | draft (2026-12-22) |
| [[Q-SPEC-003 Items, Decks and Events]] | What the engine, the learning app and Moonkale agree on for flashcards and exercises: ids, items, decks, the history of answers, how dates follow | draft (2026-12-23), nothing built; five questions for Daniel |

The features still to implement are listed in [[Feature Backlog]].
