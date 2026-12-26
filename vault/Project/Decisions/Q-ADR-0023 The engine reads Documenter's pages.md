#design

> **Status: accepted (2026-12-26, Daniel; proposed by Claude, for E2).** Related: [[Backlog E Code and Markdown]], [[Q-ADR-0017 Code is read from its text]], [[Q-ADR-0019 Examples run at build time and their results are committed]], [[Q-ADR-0015 Citations as Pandoc writes them]].

> Sources: Daniel, 2026-12-25 ("replacing documenter.jl is good. The same would be also nice for Lean"); `docs/` of Lenticulum.jl at `3b99f9a8` and of LenticulumLM; `engine/src/lib/documenter.ts`.

## Context

A Julia package with a vault has two sites, the vault's and Documenter.jl's, each with its own search, look and links. Since E8 the engine makes a page for each symbol that a note names. What Documenter.jl still does alone in the two repositories that have it: 21 and 5 pages written in its syntax (`@autodocs` 53 times, `@index`, `@docs`, `@id`, citations), the check that exported names are documented, and 12 tutorials that Literate.jl runs. Neither has a doctest. No version but `dev` and `preview` is listed.

## Options

1. **The pages:** rewritten as notes; read as they are.
2. **`@autodocs`:** every docstring in full on the page, as Documenter.jl; a list with each symbol's first sentence, leading to its page.
3. **Docstrings from:** the source text, as now; Julia.

## Decision

1. The engine reads Documenter's pages as they are, with the option `code`. A note with one of its blocks or an `@id` title is such a page. `@meta`, `@docs`, `@autodocs` (`Modules`, `Pages`, `Order`, `Public`, `Private`), `@index`, `@example`, `@repl`, `@setup`, `@bibliography`, `[…](@id …)`, `[…](@ref …)`, `[…](@cite)`, ``` ``math`` ``` and `!!! note` work; `@contents` is dropped, as a page has one beside it; `@eval` and `@raw` are left out with a warning.
2. `@autodocs` is a list with the first sentences. The docstring is on the symbol's page, once, and in the preview. `@docs` shows it in full.
3. The build warns of exported names without a docstring, of those in no `@docs` or `@autodocs`, and of blocks that find nothing.
4. A page is named after its first title. Its name does not count for `[[…]]` if a note has it too.
5. Tutorials stay Literate.jl's: it writes Markdown, which the engine shows.

## Not decided here

- **Switching a repository** is its own step, with its addresses (`api/dev/…/`) kept.
- **Versions.** The engine builds one. Whoever needs the documentation of an old release has the repository at its tag.
- **`objects.inv`**, through which other packages' Documenter sites link here, is not written.
- **Lean** (`doc-gen4`) is E10.

## Consequences

- One site, search and graph for both. No Julia is needed for the API, only for tutorials that changed.
- Tried on Lenticulum.jl, whose tutorials were taken without running them: all 708 entries of Documenter's search index are on the same pages, and no link is newly broken. The largest page is 21 KB compressed instead of 33.
- What only Julia knows is missing: docstrings that macros make or `@doc` adds elsewhere, and Julia's checks of a doctest.
- Reading many docstrings in one go takes a click each.

Lenticulum.jl has switched since (2026-12-26), with its tutorials' results; LenticulumLM switches by its pull request 4.

Not checked: other packages, Safari, Firefox, phones.
