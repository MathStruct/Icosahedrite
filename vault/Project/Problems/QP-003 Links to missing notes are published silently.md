#open-problem

> **Status: solved (2026-12-22): option 1 (A15), see [[Backlog Done 2026-12]].** The links themselves are the sites' to fix. Related: [[Baseline 2026-12-17]], [[Q-ADR-0002 Static, small and not bound to Obsidian]].

> Sources: measured 2026-12-17 with `tools/parity.ts` on the six sites built from `main` (4e13764); `https://mathstruct.org/Moonkale/Overview` answered 404 the same day.

**Problem.** A wikilink or markdown link to a note that is not in the build becomes an ordinary
link (`<a href="./Overview" class="internal" data-slug="Overview">` on Moonkale's
`Getting-Started`), and the reader gets GitHub's 404. The build says nothing. In the baseline:
Moonkale 56 links to 31 targets (`Overview`, `Problem-Template`, `Prompt19`, …), Sophia 16 to 10,
Lenticulum.jl 5 to 4 (Documenter's `@ref` among them), LenticulumLM 1 (`./LICENSE`). Some targets
are excluded on purpose by the site's ignore patterns (templates, prompts), some are typos or
renamed notes.

**Options.**
1. The build lists unresolved links per note (as `site.sh` lists KaTeX errors), and the page marks
   them (no link, a dotted underline), so a reader is not sent to a 404.
2. The build fails on them, with an allow-list per site.

**Leaning.** Option 1 in the rebuild (A15), and in Quartz now as B2 since it costs little (dropped with Quartz, A13); the
sites fix their links from the list. Option 2 is too strict while the vaults are written by many
agents.
