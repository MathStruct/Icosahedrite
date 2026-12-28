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
| E14 | A click on code named in a text, or on the place of a symbol or an excerpt, opens the source file at its line, highlighted, beside the page (the pane of D6); where there is no pane, as a page of its own | planned | — | high | nothing for a note; the file is loaded on the click, its size to be measured | now such a link leaves the site for GitHub, and the reader loses the text. Helps Julia and Lean at once |
| E11 | Rust for the option `code`: items by module path, `///` and `//!` as docstrings | planned | — | high | nothing by itself; a page for each symbol named, as for Julia | Moonkale (700 files), instruments (232) and Sophia (142) have notes about Rust code that link to none of it |
| E12 | TypeScript for the option `code`: exports by file, `/** … */` as docstrings | planned | — | medium | as E11 | this engine's own notes, mathstruct.org; Moonkale has 10 files |
| E13 | sophialang's `.sph` files for the option `code`, and their highlighting | planned | a decision in Sophia on what a `.sph` file is | medium | as E11 | Sophia's own language, documented on its site |

E2, the replacement of Documenter.jl, is done in the engine ([[Q-ADR-0023 The engine reads Documenter's pages]]); each repository switches by itself.
E8, E9 and E10 are done too ([[Backlog Done 2026-12]]).

## E11 to E14: more languages, and the source beside the page

> Asked for by Daniel, 2026-12-28: beside Lean and Julia also Rust, TypeScript and Sophia; code quoted in a text opens its source file on a click, possibly on the right.

**What there is.** `definitionsIn` in `engine/src/lib/sources.ts` reads Julia and Lean from their text ([[Q-ADR-0017 Code is read from its text]]); each further language needs a reader that gives the same `Definition`. Names, pages, lists and excerpts (`engine/src/lib/code.ts`) work from these, but the names that a note may write (`symbolName`), the file endings and `Definition.language` know the two languages only. Links to files are made in one place, `sourceUrl`, and lead to GitHub. The pane shows any page of the site by its address (`engine/src/client/beside.ts`).

**E14, proposed.**

- A source file gets a page of the site, `source/<path>`, with a line's number as its anchor and a link to GitHub. It is not in the search, the graph, the explorer, the feeds or the sitemap.
- Only the files that a page links to get one. All of them would be 2.2 MB compressed for Moonkale's Rust and 1.7 MB for Lenticulum.jl's Julia as plain text, and more with highlighting.
- A plain click opens it in the pane; a click with Ctrl or the middle button opens it as a page. Without JavaScript, on a narrow window or without `panes` the link is an ordinary one to that page.
- To decide: whether `` `lens` `` goes on leading to the symbol's page (docstring, backlinks), with the source one click further, or to the source directly. Proposed: the symbol's page stays the target of a name, and opens in the pane too; its place, a path with a line and the head of an excerpt lead to the source. This changes a click that [[Q-ADR-0021 A name alone leads to its code]] settled, so it needs an ADR.

**E11, Rust.** Names are written `crate::module::Item`, so the names in notes have to allow `::`. The module comes from the file's path, `mod` and `#[path]` (Sophia names a crate's root after the crate). Methods come from `impl` blocks, and what a macro makes is not seen. Sophia and Moonkale have a note beside a source file, `parser.md` at `parser.rs`: a file's name should go on leading to that note.

**E12, TypeScript.** There are no modules by name: a symbol is known by its file and its export. Proposed address: `code/<path without ending>/<name>`. The package `typescript` is only a development dependency of the engine; a reader from the text, as for the others, needs none.

**E13, sophialang.** No repository here has a `.sph` file, and no note says what one is (looked for on 2026-12-28). Definitions are in Sophia's store and are *printed* in a profile, Julia's or Rust's (its SPEC-005); its lexer knows line comments, but docstrings are not described. So Sophia has to say first which profile a file is in and where its documentation stands. Until then `@file` can show regions and lines of such a file, without highlighting.

Proposed order: E14, E11, E12, E13.
