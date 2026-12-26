#overview

> Section E of the [[Feature Backlog]]: code symbols as the third kind of entity, so a vault links
> into the code it documents and the code's documentation links back, for repositories that mix
> code and a vault (Lenticulum.jl, LenticulumLM), where Documenter.jl's API pages cannot be linked
> from the vault today. Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*,
> section E; row ids follow it, E5 and E6 split its E3); [[Q-ADR-0002 Static, small and not bound to Obsidian]].

Documenter.jl and the engine relate in one of two ways, chosen per repository: **coexistence**
(near term: Documenter.jl keeps building the API pages, the engine reads its output and links both
ways; nothing changes in Lenticulum.jl's or LenticulumLM's pipelines) or **replacement** (E2,
deferred: the engine renders the docstring pages itself, with one search and one graph).

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| E2 | Replacement of Documenter.jl: the engine renders the docstring pages, one search and one graph for API, tutorials and notes | proposed | E1, E4 | low | none | one stack per repository; deferred |
| E9 | A statement and its formalization are connected: a theorem shows the Lean declarations that prove it, with what differs, and a declaration's page shows the statement | proposed | — | medium | a line at the theorem | Daniel, 2026-12-25; the vault keeps this by hand in one table |

Daniel, 2026-12-25: replacing Documenter.jl (E2) is wanted, and the same for Lean. So E2 covers both languages: for
Lean it stands in for `doc-gen4`. E8, names that lead to their code, is done ([[Backlog Done 2026-12]]); both rows left are for later.

**What E9 can build on.** Theorems have ids (Q-ADR-0009), `formalizes` and `proves` are types of edges
(Q-ADR-0016), `<lean:…>` is a badge for Mathlib's declarations (C23), and Lean files are read already. The
note *Formal Verification in Lean* of Lenticulum.jl has the content: a table of statement, Lean name, what differs, and the Julia
function with its test. Its third column must stay visible, because a Lean theorem is
often not quite the statement. Open: whether the connection is written at the theorem, in the Lean docstring, or in such a table.
