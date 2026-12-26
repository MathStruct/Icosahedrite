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
since 2026-12-26: the engine renders the docstring pages itself, with one search and one graph).

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| E10 | The counterpart for Lean, in place of `doc-gen4`: a page per file with its text and its declarations in order | built, waits for the decision ([[Q-ADR-0024 A page for each Lean file]]) | — | low | none on other pages | Daniel, 2026-12-25; the declarations have pages since E8, but nothing lists them by file |

E2, the replacement of Documenter.jl, is done in the engine ([[Q-ADR-0023 The engine reads Documenter's pages]]); each repository switches by itself.
E8 and E9 are done too ([[Backlog Done 2026-12]]).
