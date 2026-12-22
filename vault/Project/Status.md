#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-22: all seven MathStruct sites have switched, and Quartz is removed on the branch (A13).
Its merge waits for two sites outside the organisation, see *Next*.

## Branches

| branch | state |
|---|---|
| `main` | what the sites build from (FiniteFields: from a commit of it); still has Quartz |
| `claude/sharp-cannon-8yw2cq` | A13, Quartz removed; **not to be merged before the first point of *Next*** |

## Done last

- A11 ([[Backlog Done 2026-12]], [[The Switch 2026-12-22]]): the six sites switched, each checked as
  deployed; `tools/sites/` and `ICOSAHEDRITE=1` removed.
- A13 ([[Backlog Done 2026-12]]): Quartz removed.
- ModularEIT.jl and mage-game, prepared and compared with their Quartz builds: no URL lost, no link newly
  broken. The engine has a German interface for mage-game.
- FiniteFields switched and is checked as deployed: its 37 old URLs load, 70 links followed, none broken.
  Its engine stays pinned (its ADR-0008), so it gets a fix here only when the commit in its
  `site/build.sh` is moved.
- A14 ([[Backlog Done 2026-12]]): this vault's site and its deployment.
- A10 ([[Backlog Done 2026-12]]): `tools/budget.sh`, and the job `budget` in CI: 10 KB
  of script and data a page. [[Q-ADR-0007 One configuration file per site]] is accepted.
- A9 ([[Backlog Done 2026-12]], [[Q-ADR-0007 One configuration file per site]]): one configuration
  file per site, the choice of the engine by it, and `--serve` with the new engine.
- A8 and C16 ([[Client Features 2026-12-22]]); [[Q-ADR-0006 Client features without a router]] is
  accepted.

## Next

1. Two sites outside the organisation still build with Quartz from this repository's `main`, and their
   next build fails if A13 is merged before they switch: `DanielBoigk/ModularEIT.jl` and
   `MagierSpieleSchmiede/mage-game`. Their switches are pull requests from their branches
   `claude/sharp-cannon-8yw2cq`. In this order: merge those two, merge A13, then rerun mage-game's deploy
   workflow, whose German interface (`de` in `engine/src/lib/strings.ts`) comes with this branch. Its
   `preview` branch still has the old `build.sh` and needs a push from `master` first. Sites that hold a
   commit already, which A13 does not touch: `MathStruct/Instruments`, `MathStruct/wiki-template`,
   `MagierSpieleSchmiede/game-template`. Found with GitHub's code search, which covers public default
   branches: a private repository could be missing.
2. A15 can start any time; it would have found most of the links listed as broken in [[The Switch 2026-12-22]].
3. Daniel: whether the three sites that hold a commit should switch too. wiki-template has a component of
   its own (`ReadingGuide`), for which the engine has no counterpart.
4. Sections C–E (Daniel's specification v2, added 2026-12-17) follow parity: phase 2 starts with
   C22, the two-pass build. C19 (popovers) builds on A8's link previews.

## How to rerun the comparisons

Fetch this branch before starting: another session may have pushed to it.

Clone the site repositories **with their full history**: a shallow clone dates every note alike,
which hid the wrong dates until 2026-12-22. To compare a change with `main`: make a worktree of it
(`git worktree add --detach ../engine-main origin/main`), then `tools/baseline.sh ../engine-main <out>
<site repos…>` and `tools/baseline.sh <this checkout> <out2> <site repos…>`. Tables with
`npx tsx tools/survey.ts table <out>/*.survey.json` and
`npx tsx tools/parity.ts summary <out>/*.weight.json`; per site
`npx tsx tools/parity.ts compare <out>/<site>.weight.json <out2>/<site>.weight.json`. Both builds must
be weighed by the same `tools/parity.ts`. A site as it was with Quartz: its commit
before the switch, built by `tools/baseline.sh` of `1da9008` with that commit as the engine.

The size budget: `tools/budget.sh <out> <site repos…>`, about a minute with the CT-ML Wiki.

The engine alone: `mathstruct/site.sh site vault [--serve]` builds this vault (into `site/public/`)
or serves it, `ICOSAHEDRITE_DIR=<this checkout> site/build.sh` in a site's repository that site. One
at a time for each checkout: builds and the dev server share
`engine/.astro/`.

## Open

- The CT-ML Wiki's repository: GitHub runs its own Pages build of `master` beside the deploy workflow,
  so the site's Pages source may not be "GitHub Actions"; whichever ends last is published. Daniel
  has to look at the setting.
- mathstruct.org's `projects/sophialang` links to a note of Sophia that moved from `vault/Design/` to
  `vault/Research/` (Minimal Binaries); Moonkale has two broken links and LenticulumLM one
  ([[The Switch 2026-12-22]]).
- Comments were not seen working on any switched site: giscus cannot be reached from the container.
- FiniteFields shows the date of the build on every note: its `build.sh` copies the notes out of the
  repository first.
- Moonkale's CI (not the site) fails in `live-preview-properties`: twice on 2026-12-22 on the same
  commit, probably since Playwright, which its CI does not pin, brings Firefox 162 instead of 159.
  Not confirmed, not fixed; it belongs to Moonkale.
- A vault note `404.md` is not built; the engine's own `404.html` is written (in Quartz two
  emitters race for that file).
- The baseline counts no bytes from other hosts (Quartz's fonts, KaTeX and TikZJax CSS, giscus).
- `tools/parity.ts` does not compare the dates shown on pages.
- The repository is now `MathStruct/Icosahedrite` on GitHub ([[Q-ADR-0004 The engine's name]]). GitHub
  redirects the old address, which the sites still on Quartz have, as long as no new
  `MathStruct/quartz` is made. The engine's checkout in a site is still called `.quartz/`
  (`docs/quartz/`).
- Building Lenticulum.jl rewrites its `vault/Bibliography.md` (the site's own step, with either
  engine); restore it in the site checkout after a comparison.
- Sections C–E are not specified beyond Daniel's v2 list: card format, edge types and the
  pass-1 index want a `Q-SPEC` before D1 and C22 start; their costs are expectations.
