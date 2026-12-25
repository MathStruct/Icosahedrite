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
| E8 | A name in a note leads to its code: `` `lens` `` alone is a link too when it can only mean one function, in Julia and in Lean | proposed | E1 | medium | the link's markup; a page per symbol named | Daniel, 2026-12-25: the vault of Lenticulum.jl names functions all the time, and finding one means searching the repository |
| E9 | A statement and its formalization are connected: a theorem shows the Lean declarations that prove it, with what differs, and a declaration's page shows the statement | proposed | E8 | medium | a line at the theorem | Daniel, 2026-12-25; the vault keeps this by hand in one table |

Daniel, 2026-12-25: replacing Documenter.jl (E2) is wanted, and the same for Lean. So E2 covers both languages: for
Lean it stands in for `doc-gen4`. All three rows are for later.

**What E8 has to decide.** The option `code` (Q-ADR-0017) links `` `Module.lens` `` and `` [`lens`](@ref) ``, and it is
off for Lenticulum.jl. Counted in that vault on 2026-12-25 (294 notes, 2,844 symbols in its Julia and
Lean files), names in backticks outside code blocks:

| the name | mentions | different names |
|---|---|---|
| is written with its module: linked today | 102 | 55 |
| means exactly one symbol | 5,448 | 970 |
| could mean several (`energy`, `solve!`) | 616 | 98 |
| is no symbol of the repository | 4,744 | 1,624 |

So switching `code` on is not enough: it would link about 100 of the 5,550 mentions that have one meaning. Some
of the 970 names are ordinary words or letters too (`gap`, `tree`, `alpha`), where a link could be
wrong; a rule could be to link only exported or documented names, or only the first mention in a section. For the
98, the module the note is about could decide. About 1,000 symbol pages with published addresses follow, and
renaming a function then needs an entry in `removedPaths`, or a rule that lets such pages go.

**What E9 can build on.** Theorems have ids (Q-ADR-0009), `formalizes` and `proves` are types of edges
(Q-ADR-0016), `<lean:…>` is a badge for Mathlib's declarations (C23), and Lean files are read already. The
note *Formal Verification in Lean* of Lenticulum.jl has the content: a table of statement, Lean name, what differs, and the Julia
function with its test. Its third column must stay visible, because a Lean theorem is
often not quite the statement. Open: whether the connection is written at the theorem, in the Lean docstring, or in such a table.
