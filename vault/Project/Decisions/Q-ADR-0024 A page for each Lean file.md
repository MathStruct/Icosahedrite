#design

> **Status: accepted (2026-12-26, Daniel; proposed by Claude, for E10).** Related: [[Backlog E Code and Markdown]], [[Q-ADR-0017 Code is read from its text]], [[Q-ADR-0022 Formalizations are kept in one table]], [[Q-ADR-0023 The engine reads Documenter's pages]].

> Sources: Daniel, 2026-12-25 ("replacing documenter.jl is good. The same would be also nice for Lean"); `lean/` of Lenticulum.jl at `725d4c77`; `engine/src/lib/leanPages.ts`.

## Context

Lean's documentation tool, `doc-gen4`, makes a page for each file: its texts (`/-! … -/`) and its declarations in order, each with its docstring and statement. The engine has a page for a declaration that a note names (E8), and nothing that shows a file. In Lenticulum.jl that is 151 files with 3,525 declarations and 522 texts, among them the explanation at the head of nearly every file, which no site shows. `doc-gen4` has to compile the project with Mathlib to run.

## Options

1. **The unit:** a page per file; a page per declaration; both.
2. **Read from:** the source text, as now; Lean's environment, as `doc-gen4` does.
3. **On or off:** with `code` for every site; an option.

## Decision

1. A page per file, at `code/lean/<module>`, e.g. `code/lean/Lenticulum/SmallBounds`. It has the file's texts and its declarations in their order, with the `variable` lines between them, since the statements rely on these. The first title is the page's. A declaration that a note names keeps its own page, and the two link to each other; the others are shown here alone, which saves some thousand pages.
2. From the source text, as [[Q-ADR-0017 Code is read from its text]] has it. A statement is shown as it is written: structures, classes and inductive types whole, definitions up to eight lines with their body, theorems without their proof. `private` ones are left out.
3. An option, `code.leanFiles`, off by default.
4. In a note `` `Walks.lean` ``, `` `lean/Len/Walks.lean` `` and `` `Len.Walks` `` lead to the page, with a line number (`` `Walks.lean:42` ``) to the repository as before. In a file's text `` `vault/Topic/Note.md` `` leads to that note, so notes and files have each other among their backlinks.
5. A page is in the search. Like the other pages of code it is one entry in the explorer, not in the feeds, and in the graph if a note names it.

## Consequences

- No Lean is needed, nor a compiled Mathlib, and the page has the site's look, search and links.
- What only Lean knows is missing: the types of implicit arguments, what `variable` adds to each theorem, instances and lemmas that attributes and macros make (`@[simps]`, `to_additive`), links from the names within a statement, and links into Mathlib.
- With this change a Lean declaration ends where the next `omit`, `variable` or text begins; 783 of Lenticulum.jl's 3,525 had run on into it, in the lines their links lead to.
- Tried on Lenticulum.jl: 152 pages with 3,541 declarations (30 of them instances without a name; 14 `private` ones left out), 2,038 of which were shown nowhere before. The largest page is 14 KB compressed, the site grows from 105 to 115 MB, the build from 99 to 106 seconds. No address is lost, no link newly broken. In 59 notes a file's name leads to its page now instead of the repository.
- A page is long to read through if its file is: the table of contents has the file's sections, not its declarations.

Not checked: the other repositories with Lean files (FiniteFields 6, Moonkale 2, Sophia 2), none of which has `code` on; Safari, Firefox, a real phone.

Lenticulum.jl has it since 2026-12-27: 169 files, each page answers on the live site.
