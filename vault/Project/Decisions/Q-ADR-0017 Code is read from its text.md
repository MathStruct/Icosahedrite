#design

> **Status: accepted (2026-12-24, Daniel; proposed by Claude).** Related: [[Backlog E Code and Markdown]] (E1, E3–E6), [[Q-SPEC-002 The Two Passes and the Index]], [[Q-ADR-0016 Cards have ids and typed edges]].

## Context

Section E asks for links between a vault and the code it is about: a symbol's name in a note leads to its definition and docstring, and a symbol shows the notes that discuss it. The backlog left open where the definitions come from.

## Options

1. **Where definitions come from:** Julia itself (`Base.doc`); Documenter.jl's output; the text of the source files.
2. **What a symbol is on the site:** a link to the repository; an entry in a list; a page.
3. **Which symbols get a page:** all; those with a docstring; those that a note names.

## Decision

Built this way, with the option `code` of a site:

1. The engine reads the files' text (`engine/src/lib/sources.ts`), Julia's and Lean's. A build needs neither language, takes well under a second for it, and cannot fail for a package that does not load.
2. A symbol that a note names has a page, `code/<module>/<name>`: its kind, its place in the repository at the commit built, its signature, its docstring and its other methods. It is a note to the engine, so it has backlinks, a preview, typed edges and a place in the graph. It is not in the feeds or among the recent notes.
3. In a note, `` [`lens`](@ref) ``, `[[Module.lens]]`, `[[src/lens]]` and `` `Module.lens` `` lead to the page; `` `path/file.jl:42` `` leads to the line in the repository. A note with the same name goes first. `` `lens` `` alone stays as it is (changed by [[Q-ADR-0021 A name alone leads to its code]], proposed).
4. ```` ```@file path/file.jl#lens ```` shows a definition or a region (`# region: name` to `# endregion`). For lines (`#L10-L20`) the build asks for a short hash of them, `#L10-L20@1a2b3c4d`, and warns when they are others.
5. `code.dir` is a checkout beside the vault; without it the build fetches `code.ref` of `code.repo`. A branch of the vault can name another `ref` in its `site.config.ts`.

## Consequences

- What only exists when the code runs is not found: definitions made by macros, docstrings added elsewhere with `@doc`.
- Documenter.jl's pages stay as they are. Replacing them (E2) would need pages for all symbols and its checks.
- The address of a symbol's page goes when no note names it any more; the check of published addresses (C13) says so.
- Other languages need a reader each; regions and lines work in any file.
