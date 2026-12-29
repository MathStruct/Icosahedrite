#overview

> The decisions recorded for MathStruct's site engine, numbered `Q-ADR-nnnn`. A decision is
> `proposed` until Daniel accepts it. An accepted decision is not reopened without a new ADR that
> supersedes it. Use the ADR template (`vault/templates/ADR Template.md`) for a new one.

> Sources: original to this repository.

The log starts on 2026-12-17. Decisions taken before then and recorded retrospectively say so in
their status line.

| # | Decision | Status |
|---|---|---|
| [[Q-ADR-0001 One shared engine for every site]] | Every MathStruct site builds with this repository; a site keeps only its configuration | accepted (retrospective) |
| [[Q-ADR-0002 Static, small and not bound to Obsidian]] | The output stays static, every page stays small, every feature is for all sites; Obsidian parity is not a goal | accepted 2026-12-17 |
| [[Q-ADR-0003 Rebuild the engine on Astro]] | Rebuild the engine on Astro, reusing the unified plugins, in phases checked against the Quartz builds | accepted 2026-12-17 |
| [[Q-ADR-0004 The engine's name]] | The rebuilt engine is called icosahedrite; the repository is renamed when the first site switches | accepted 2026-12-17 |
| [[Q-ADR-0005 The page shell without scripts]] | The page has the explorer open down to itself and fetches the rest on demand; folding, menu and theme without scripts; fonts and KaTeX from the site | accepted 2026-12-22 |
| [[Q-ADR-0006 Client features without a router]] | The browser's own navigation with prefetching instead of a client router; Mermaid as SVG at build time; search, graph and previews loaded on use | accepted 2026-12-22 |
| [[Q-ADR-0007 One configuration file per site]] | A site is configured by one `site.config.ts`; having it is what makes the new engine build the site | accepted 2026-12-22 |
| [[Q-ADR-0008 Pass 1 renders, pass 2 fills in]] | Pass 1 renders each note, pass 2 only fills in what depends on others, instead of rendering every page in pass 2 | accepted 2026-12-22 |
| [[Q-ADR-0009 Theorems are callouts with an id]] | A theorem is a callout with a block id, counted through its note; links to it read "Theorem 3 (Yoneda) in *Note*" | accepted 2026-12-22 |
| [[Q-ADR-0010 Proofs, hints and solutions fold]] | Proofs, hints and solutions are callouts shown as `<details>`, only proofs open; an exercise is one more kind of theorem | accepted 2026-12-23 |
| [[Q-ADR-0011 Learning data is a list of events]] | The learning app records every answer as an event and computes the rest; IndexedDB in the app, SQLite in Moonkale; "don't know, keep it hidden" is no grade | accepted 2026-12-23 |
| [[Q-ADR-0012 The learning app stands apart from the websites]] | A static, offline web app on a host and in a repository of its own; the websites store nothing for it; native later | accepted 2026-12-23 |
| [[Q-ADR-0013 Flashcards are callouts and decks are lists]] | Flashcards are callouts, exercises and theorems are items when a note asks, a deck is a file that lists items | accepted 2026-12-23 |
| [[Q-ADR-0014 Macros are a file of the vault]] | `macros.tex` and `macros.typ` in the vault's root; the comment behind a macro names its definition, where the symbol leads | accepted 2026-12-24 |
| [[Q-ADR-0015 Citations as Pandoc writes them]] | `[@key]` from BibTeX or Hayagriva, by author and year; each note ends with its references, one note can list all | accepted 2026-12-24 |
| [[Q-ADR-0016 Cards have ids and typed edges]] | `.card` files are listed by tag, linked by name, and related to cards and pages by edges of any type | accepted 2026-12-24 |
| [[Q-ADR-0017 Code is read from its text]] | names of symbols in a note lead to pages with their docstrings, read from Julia's and Lean's source files | accepted 2026-12-24 |
| [[Q-ADR-0018 Program cards run in a frame made by the app]] | The learning app runs a site's program cards in a sandboxed `srcdoc` frame, for which its content policy gets `blob:` and one hash | accepted 2026-12-24 |
| [[Q-ADR-0019 Examples run at build time and their results are committed]] | A block ` ```julia @example ` is run when the site is built; its result is committed with a digest of what it depends on, and shown only while that fits | accepted 2026-12-25 |
| [[Q-ADR-0020 One engine for everyone with a MathStruct preset]] | How the engine becomes usable outside MathStruct: neutral defaults and a preset, the look as options, a command, then a package on npm | accepted 2026-12-25 |
| [[Q-ADR-0021 A name alone leads to its code]] | `` `lens` `` in a note leads to the symbol it means, or to a list of those it may mean; such pages may go without stopping a build | accepted 2026-12-26 |
| [[Q-ADR-0022 Formalizations are kept in one table]] | the table of statements and Lean names is read, and each row shown at its theorem, in its note and at the declaration | accepted 2026-12-26 |
| [[Q-ADR-0023 The engine reads Documenter's pages]] | pages written for Documenter.jl are read as they are; `@autodocs` is a list that leads to the symbols' pages | accepted 2026-12-26 |
| [[Q-ADR-0024 A page for each Lean file]] | with `leanFiles`, a page per Lean file has its text and all its declarations in order; declarations that no note names get no page of their own | accepted 2026-12-26 |
| [[Q-ADR-0025 Pages beside the page]] | with the option `panes`, the right column has tabs: other pages, and the statements a page relies on; no library, no windows | accepted 2026-12-27 |
| [[Q-ADR-0026 Source files open beside the page]] | a source file that the site links to has a page, `source/<path>`; a click on a link to code opens it in the pane | accepted 2026-12-28 |
| [[Q-ADR-0027 The chosen language is kept in the browser]] | every note offers the languages of the site; an original goes to its translation for a reader who chose that language, and stands in where there is none | accepted 2026-12-29 |
