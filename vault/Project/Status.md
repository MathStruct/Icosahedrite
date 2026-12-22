#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-22: Sophia and Moonkale have switched (A11) and are checked as deployed; four sites are open as pull requests.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from: Quartz and the new engine, with the fix of the git dates (48cb394) |
| `claude/sharp-cannon-8yw2cq` | here, restarted from `main`: the dates of Moonkale's `sophia/` notes. In the site repositories, a branch of the same name: the switch commit |

## Done last

- A11, half done: engine 15, Sophia 24 and Moonkale 46 are merged. As deployed, all 360 and 603 URLs
  of the old sitemaps load, and search and graph work ([[The Switch 2026-12-22]]). Moonkale's notes
  under `sophia/` show the date of the build, as they did with Quartz; fixed on this branch, not on
  `main` yet, and Moonkale has to be deployed again after it is merged.
- A11, prepared ([[The Switch 2026-12-22]]): the switch commits of the six sites, compared with
  Quartz. The comparison found that the new engine dated notes by their first commit instead of
  their last; fixed, with a test.
- A14 ([[Backlog Done 2026-12]]): this vault's site and its deployment.
- A10 ([[Backlog Done 2026-12]]): `tools/budget.sh`, and the job `budget` in CI: 10 KB
  of script and data a page. [[Q-ADR-0007 One configuration file per site]] is accepted.
- A9 ([[Backlog Done 2026-12]], [[Q-ADR-0007 One configuration file per site]]): one configuration
  file per site, the choice of the engine by it, and `--serve` with the new engine. The six sites'
  files wait in `tools/sites/`.
- A8 and C16 ([[Client Features 2026-12-22]]); [[Q-ADR-0006 Client features without a router]] is
  accepted.
- `static/contentIndex.json` has to stay until the last site has left Quartz (A13): the Quartz
  sites' search fetches it from every other site. The other way round, a switched site's search
  finds nothing on a Quartz site.

## Next

1. A11: merge this branch (the dates of linked folders and of merged files), then rerun Moonkale's
   deploy workflow. Then merge the remaining pull requests in this order, looking at each deployed
   site before the next:
   [LenticulumLM 1](https://github.com/MathStruct/LenticulumLM/pull/1),
   [Lenticulum.jl 47](https://github.com/MathStruct/Lenticulum.jl/pull/47),
   [CT-ML Wiki 1](https://github.com/MathStruct/CategoryTheory-ML-Wiki/pull/1),
   [mathstruct.org 35](https://github.com/MathStruct/MathStruct.github.io/pull/35).
   Then remove `tools/sites/`.
2. A15 can start any time.
3. Daniel: whether section B is worth doing.
4. Sections C–E (Daniel's specification v2, added 2026-12-17) follow parity: phase 2 starts with
   C22, the two-pass build. C19 (popovers) builds on A8's link previews.

## How to rerun the comparisons

Fetch this branch before starting: another session may have pushed to it.

Clone the six site repositories **with their full history**: a shallow clone dates every note
alike, which hid the wrong dates until 2026-12-22. Quartz (a site's `master` before its switch): make a worktree of `main` (`git worktree add --detach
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
a site's repository that site (`ICOSAHEDRITE_DIR`, without `SITE_CONFIG`, once it has switched). One at a time for each checkout: builds and the dev server share
`engine/.astro/`.

## Open

- Moonkale's CI (not the site) fails in `live-preview-properties`: twice on 2026-12-22 on the same
  commit, probably since Playwright, which its CI does not pin, brings Firefox 162 instead of 159.
  Not confirmed, not fixed; it belongs to Moonkale.
- A vault note `404.md` is not built; the engine's own `404.html` is written (in Quartz two
  emitters race for that file).
- The baseline counts no bytes from other hosts (Quartz's fonts, KaTeX and TikZJax CSS, giscus).
- `tools/parity.ts` does not compare the dates shown on pages.
- The repository is now `MathStruct/Icosahedrite` on GitHub, renamed ahead of the plan
  ([[Q-ADR-0004 The engine's name]]: at the first switch). GitHub redirects the old address, which the
  `build.sh` of a site that has not switched still has, as long as no new `MathStruct/quartz` is
  made. The workflow `Check` goes by the owner now, not by the repository's name. The engine's checkout
  in a site is still called `.quartz/` (`docs/quartz/`).
- The parity harness counts quote marks and list looseness as differences, where the engine is the
  correct one ([[Markdown Pipeline 2026-12-17]]); they will show in every comparison until the
  switch.
- Building Lenticulum.jl rewrites its `vault/Bibliography.md` (the site's own step, with either
  engine); restore it in the site checkout after a comparison.
- Sections C–E are not specified beyond Daniel's v2 list: card format, edge types and the
  pass-1 index want a `Q-SPEC` before D1 and C22 start; their costs are expectations.
- Quartz's docs build (CI) runs with the committed `quartz.config.ts`, which is Lenticulum's
  (title suffix " · Lenticulum"); harmless for the smoke test, but misleading.
