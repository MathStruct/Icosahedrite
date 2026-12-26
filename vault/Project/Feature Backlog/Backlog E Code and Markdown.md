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

Daniel, 2026-12-25: replacing Documenter.jl (E2) is wanted, and the same for Lean. So E2 covers both languages: for
Lean it stands in for `doc-gen4`. E8 and E9 are done ([[Backlog Done 2026-12]]); E2 is for later.
