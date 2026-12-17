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
| E1 | The symbol index: a build step writes Julia's definitions and docstrings (fully qualified name, file, line, signature, module) to JSON, from `Base.doc` bindings or from Documenter.jl's output, whichever is less fragile in CI (not yet tried); `` [`lens`](@ref) `` and `[[src/Lenticulum.lens]]` resolved in pass 1; unresolved symbols in C12's report; symbols link back to the notes that document them ("Documented further in …"), notes show "Defined in `src/lens.jl:42`" and the docstring on hover (C19). Needs Julia in the site's CI | planned | C22 | medium | none; docstrings fetched on hover with C19 | code and vault linked in both directions |
| E3 | Code included by symbol or anchor (```` ```@file src/lens.jl#lens ```` or `# region: lens`), line ranges only where neither exists, with a build warning when a range drifts | planned | E1 | medium | none | line numbers drift with every edit above them |
| E4 | Symbols as nodes of the typed graph: cards and pages attach `implements`, `defined-by`, `formalizes` edges to fully qualified names | planned | E1, D1 | medium | none beyond D1's graph | links that survive a refactor |
| E5 | The same concept in Julia, Lean and Haskell tabs, each linking to its symbol | proposed | E1 | low | none (tabs exist, A4) | one concept, several implementations |
| E6 | A vault branch pins a branch or ref of the code repository, so docs and code preview together (with C20) | proposed | E1, C20 | low | none | evolving docs and code reviewed together |
| E7 | `@example` blocks run at build time, outputs cached by content hash as TikZ is | proposed | E1 | low | none | examples that cannot go stale; optional, last |
| E2 | Replacement of Documenter.jl: the engine renders the docstring pages, one search and one graph for API, tutorials and notes | proposed | E1, E4 | low | none | one stack per repository; deferred |
