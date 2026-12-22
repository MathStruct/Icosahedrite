#overview #open-problem

> Problems found in MathStruct's site engine, numbered `QP-nnn`. Each gets a note made from the
> problem template (`vault/templates/Problem Template.md`) and a line here. Closed problems stay
> listed, with what closed them.

> Sources: original to this repository.

| # | Problem | Status |
|---|---|---|
| [[QP-001 Every page downloads every feature]] | Every page loads one 726 KB script (218 KB gzipped) and fetches the site's whole content index (up to 1.3 MB gzipped, Moonkale and Lenticulum.jl), and loads KaTeX and TikZ CSS from a CDN whether or not it has math | solved: the sites build with the new engine (A11, 2026-12-22) |
| [[QP-002 Folder pages beside a same-named note break their links]] | A folder page `X/` beside a note `X.md` is served at `X` and `X/`; its relative links work from one only (87 broken links on seven folder pages of three sites; a 404 checked live) | solved by the new engine (A5), on every site since A11 (2026-12-22) |
| [[QP-003 Links to missing notes are published silently]] | Links to notes not in the build become ordinary links to a 404, and the build does not report them (Moonkale 31 targets, Sophia 10, Lenticulum.jl 4, LenticulumLM 1) | solved (A15, 2026-12-22): the build lists them and pages show them as marked text; the notes are the sites' to fix |
