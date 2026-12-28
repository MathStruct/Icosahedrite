#design

> **Status: proposed (2026-12-28, Claude; built for E14, which Daniel asked for on that day).** Related: [[Backlog E Code and Markdown]], [[Q-ADR-0017 Code is read from its text]], [[Q-ADR-0021 A name alone leads to its code]], [[Q-ADR-0025 Pages beside the page]].

> Sources: Daniel, 2026-12-28 ("when clicked code quote and inline directly opens the related source file? Possibly on the right side of it?"); `engine/src/lib/sourcePages.ts`, `engine/src/client/panes.ts`.

## Context

A place in the code (`` `src/lens.jl:42` ``, the line below an excerpt, "defined in …" on a symbol's page) led to GitHub, and the reader lost the text. The pane (option `panes`) can show any page of the site beside the text, but no other site's.

## Options

1. **Where the file comes from:** GitHub's raw file, fetched and highlighted in the browser; a page of the site, made by the build.
2. **Which files get a page:** all that `code.sources` names; those that something links to.
3. **What a name (`` `lens` ``) opens:** the symbol's page, as now; the source.
4. **How the pane opens:** with Alt, as for any link; with a plain click.

## Decision

- A page of the site, `source/<path>`, with a number and an id (`#l42`) for each line and a link to the file in the repository. A highlighter in the browser would be hundreds of KB, and the page would depend on another host.
- Only files that a page links to have one. They are no notes: not in the search, the graph, the explorer, the feeds or the sitemap, and marked `noindex`.
- A name leads to the symbol's page, which has the docstring and the backlinks, and from there to the source. Places and the line below an excerpt lead to the source.
- A plain click on a link to code (`code/…`, `source/…`) in the text opens it in the pane. A click with Ctrl, ⌘ or Shift, a narrow window, a site without `panes` or a browser without JavaScript follow the link as any other.
- `sourcePages: false` within `code` leads to the repository as before. It is on otherwise, for every site with `code`.

## Consequences

- A link to code from the text no longer leaves the page that is read. This changes what a click did since Q-ADR-0021.
- The files have the state of the commit that was built, as the links to GitHub had.
- The page of a file that nothing links to any more goes; the check of published addresses says so and does not stop the build, as for symbols.
- A site with much linked code grows, and its build takes longer: the measurements are in [[Backlog Done 2026-12]].
- Files whose address would be one of a file (`.json`, `.txt`, `.html`, …) go on leading to the repository.
