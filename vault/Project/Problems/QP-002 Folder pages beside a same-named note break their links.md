#open-problem

> **Status: open (2026-12-17) for the sites, which build with Quartz; solved in the new engine (A5, 2026-12-18): its folder pages write links root-relative, and the 87 links work ([[List Pages 2026-12-18]]). Closed when the sites switch (A11), or by B1.** Related: [[Q-SPEC-001 What a Site Relies On]] §4, [[Baseline 2026-12-17]].

> Sources: measured 2026-12-17 with `tools/parity.ts` on the six sites built from `main` (4e13764); checked on the live site with `curl` the same day.

**Problem.** When a vault has a note `X.md` and a folder `X/` beside it, Quartz writes `X.html`
and the folder page `X/index.html`. GitHub Pages serves the folder page at both `X/` and `X`
without a redirect, and the sites link to both forms (Lenticulum.jl: 39 links to
`Gaussian-Graphs/Beliefs`, 6 to `Gaussian-Graphs/Beliefs/`). The folder page's relative links are
written for one URL only, so from the other they point one level off. Live example: on
`https://mathstruct.org/Lenticulum.jl/Gaussian-Graphs/Beliefs/` the tag link `../tags/definition`
goes to `/Lenticulum.jl/Gaussian-Graphs/tags/definition`, which is 404 (checked with `curl`). In
the baseline: 36 broken links on Lenticulum.jl's `Gaussian-Graphs/Beliefs/`, 24 on three folder
pages of Sophia (`crates/sophia-ingest/tests/julia-semantics/{expansions,includes,parse}/`), 27 on
Moonkale's copies of them.

**Options.**
1. In Quartz now: give folder pages links that work from both URLs (root-relative links with the
   site's base path), or always link folders with a trailing slash and write their relative links
   for it.
2. In the rebuild: every internal link is root-relative with the base path
   (`/Lenticulum.jl/tags/definition`), so a page's links do not depend on the URL it was reached
   by; [[Q-SPEC-001 What a Site Relies On]] §4.5.

**Leaning.** Option 2 for the rebuild (part of A3); option 1 as B1 if the sites stay on Quartz for
long. Not checked: which of `X.html` and `X/index.html` GitHub Pages serves at `X` when both exist
(the live `Beliefs` URL answered 200; which file was not compared).
