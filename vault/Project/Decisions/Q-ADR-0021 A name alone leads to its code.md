#design

> **Status: proposed (2026-12-26, Claude, for E8); Daniel accepts or changes it.** Changes point 3 of [[Q-ADR-0017 Code is read from its text]], where `` `lens` `` alone stays as it is. Related: [[Backlog E Code and Markdown]], [[Q-SPEC-001 What a Site Relies On]].

> Sources: Daniel, 2026-12-25 ("there are many times functions named … It would be good that if one clicks them there is some way of finding them"); Lenticulum.jl at `e6952e53`, counted with the engine's own reader; `engine/src/lib/code.ts`, `engine/src/lib/sources.ts`.

## Context

A vault names functions as `` `combine` ``, rarely with their module: in Lenticulum.jl about 13,300 times alone, against 157 times in full. A name alone may mean nothing in the repository (a keyword argument), one symbol, or several.

## Options

1. **Which names:** all that one symbol has; only exported or documented ones; only the first in a section.
2. **A name with several meanings:** no link; a guess; a page that lists them.
3. **An address that goes** when a function is renamed: the build stops, as for a note; the build says so.

## Decision

With the option `code` of a site:

1. `` `lens` ``, `` `lens(x)` `` and `` `@lens` `` lead to the symbol's page if the code has one symbol of that name. Every mention does, since a reader starts anywhere. Headings, formulas and code blocks stay as they are, and so does a single letter.
2. A file named in the same paragraph, list item or table row decides between symbols of one name: in "`` `load` `` in `` `VectorPropagation.lean` ``" it is that file's. A note in a package's folder (`lib/Mycelium.jl/`) means that package's symbol first. A file's name alone leads to the file.
3. Else a name with several meanings leads to a page `code/<name>` that lists them.
4. Not counted are methods that the code adds to another package's function without a docstring (`Base.size`), and plain words that only Lean has (`map`, `copy`, `inner`): those need their file beside them.
5. A symbol's page that goes is reported by the check of published addresses (C13) and stops no build.
6. A symbol that is only mentioned is not in the graph, and the explorer has one entry for all code.
7. `code.plain` lists names that never become links.

## Consequences

- The reader follows Julia's `import … as`, `import A: f` and `const LC = LenticulumCore`, so methods are found under the function they belong to.
- Lenticulum.jl would get 2,975 pages of symbols and lists beside its 515, 97 MB instead of 43 MB, and a build of 1.5 minutes instead of 1. A note grows by 2 KB (median, not compressed); there is no new script.
- A name that is both a function and something else in a note (a field, a keyword argument) is linked to the function. In a sample of about 100 names with one plain word no wrong one was seen among Julia's; Lean's were wrong about every second time, hence point 4.
- An outside link to a renamed function ends at the page for missing addresses.

Not checked: other vaults than Lenticulum.jl's; Safari and Firefox; what search engines make of thousands of short pages.
