#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-22: A10 done, the size budget is checked in CI. Everything the first switch
(A11) needs is there; it waits for this branch to be merged.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`, `tools/` (survey, parity harness, baseline runner), `engine/` (the new engine: vault, slugs, markdown pipeline, list pages and redirects, feeds and search index, layout and components, client features, the site interface); `quartz/` unchanged; not merged |

## Done last

- A10 ([[Backlog Done 2026-12]]): `tools/budget.sh`, and the job `budget` in CI; it has not run on
  GitHub yet. [[Q-ADR-0007 One configuration file per site]] is accepted.
- A9 ([[Backlog Done 2026-12]], [[Q-ADR-0007 One configuration file per site]]): one configuration
  file per site, the choice of the engine by it, and `--serve` with the new engine. The six sites'
  files wait in `tools/sites/`.
- A8 and C16 ([[Client Features 2026-12-22]]); [[Q-ADR-0006 Client features without a router]] is
  accepted.
- `static/contentIndex.json` has to stay until the last site has left Quartz (A13): the Quartz
  sites' search fetches it from every other site. The other way round, a switched site's search
  finds nothing on a Quartz site.

## Next

1. A11, the first switch. The sites build from `main`, so this branch has to be merged first; a merge
   changes nothing for a site without a `site.config.ts`. The order in the A11 row begins with this
   vault's own site (A14), which needs an `index.md`.
2. A15 can start any time.
3. Daniel: when to merge this branch; the size budget of Q-SPEC-001 §6 (30 KB of script and data is
   what CI enforces; the engine's own pages have at most 4.8 KB, so 10 KB would notice a regression
   sooner); whether
   section B is worth doing.
4. Sections C–E (Daniel's specification v2, added 2026-12-17) follow parity: phase 2 starts with
   C22, the two-pass build. C19 (popovers) builds on A8's link previews.

## How to rerun the comparisons

Fetch this branch before starting: another session may have pushed to it.

Clone the six site repositories. Quartz: make a worktree of `main` (`git worktree add --detach
../engine-main origin/main`), then `tools/baseline.sh ../engine-main <out> <site repos…>`. The
new engine: `ICOSAHEDRITE=1 tools/baseline.sh <this checkout> <out2>
<site repos…>`. Tables with `npx tsx tools/survey.ts table <out>/*.survey.json` and
`npx tsx tools/parity.ts summary <out>/*.weight.json`; per site
`npx tsx tools/parity.ts compare <out>/<site>.weight.json <out2>/<site>.weight.json`. About two
minutes of builds each, plus the browser runs. Both builds must be weighed by the same
`tools/parity.ts`: a weight file from before A10 counts no imported modules, one from before A6 has no listings to compare, one from before A4 no article text (weigh
it again with `tools/parity.ts weigh <out>/<site>/public --name <site> --base /<path>/ --out …`).

The size budget: `tools/budget.sh <out> <site repos…>`, about a minute with the CT-ML Wiki.

The engine alone: `mathstruct/site.sh site vault [--serve]` builds this vault (into `site/public/`)
or serves it, `SITE_CONFIG=tools/sites/<site>.config.ts QUARTZ_DIR=<this checkout> site/build.sh` in
a site's repository that site. One at a time for each checkout: builds and the dev server share
`engine/.astro/`.

## Open

- A vault note `404.md` is not built; the engine's own `404.html` is written (in Quartz two
  emitters race for that file).
- The baseline counts no bytes from other hosts (Quartz's fonts, KaTeX and TikZJax CSS, giscus).
- The vault itself is not published (A14).
- The repository is now `MathStruct/Icosahedrite` on GitHub, renamed ahead of the plan
  ([[Q-ADR-0004 The engine's name]]: at the first switch). GitHub redirects the old address, which the
  sites' `build.sh` and this repository's links still have, as long as no new `MathStruct/quartz` is
  made. The workflow `Check` ran only under the old name, so it is skipped on `main` until this
  branch, where it goes by the owner, is merged. The rest of the renaming stays with A11.
- The parity harness counts quote marks and list looseness as differences, where the engine is the
  correct one ([[Markdown Pipeline 2026-12-17]]); they will show in every comparison until the
  switch.
- Building Lenticulum.jl rewrites its `vault/Bibliography.md` (the site's own step, with either
  engine); restore it in the site checkout after a comparison.
- Sections C–E are not specified beyond Daniel's v2 list: card format, edge types and the
  pass-1 index want a `Q-SPEC` before D1 and C22 start; their costs are expectations.
- Quartz's docs build (CI) runs with the committed `quartz.config.ts`, which is Lenticulum's
  (title suffix " · Lenticulum"); harmless for the smoke test, but misleading.
