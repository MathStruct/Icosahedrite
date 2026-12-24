#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-24: Daniel: "Just continue implementing all of them": the backlog's rows are worked through on `claude/sharp-cannon-8yw2cq`, one commit each: A16, C3–C5, C7, C8, C10–C12, C14, C15, C17–C20, C21, C23, D1–D5, D7, E1, E3–E6, F3, F5 and A12 are done; [[Q-ADR-0014 Macros are a file of the vault]], [[Q-ADR-0015 Citations as Pandoc writes them]], [[Q-ADR-0016 Cards have ids and typed edges]] and [[Q-ADR-0017 Code is read from its text]] are accepted.

What is open and why: F5 is done in the engine ([[Program Cards]]), Q-SPEC-003 §8 is accepted, and the app runs such cards on its branch, not merged (F11, [[Q-ADR-0018 Program cards run in a frame made by the app]], accepted); the only two are on this project's own site, which the app does not offer; F9 is done, live in the app, and Q-SPEC-003 §9 accepted; the wiki's repository runs GitHub's own Pages build from the branch beside `deploy.yml`, and whichever ends last is what is served: its Pages source should be "GitHub Actions" (Daniel's setting); the CT-ML Wiki declares `requires` for its 30 chapters of exercises, live since 2026-12-24; F7 is the app's; F10 is built on Moonkale's branch `claude/sharp-cannon-8yw2cq`, not merged, and its ADR-0033 is accepted; E2, E7 (which needs Julia) and D6 are put off by their own rows. All of this is merged (pull request 36), and mathstruct.org builds its landing pages with the engine. `wiki-template` has switched too (options `statuses`, `sourceUrl`, `shortcuts`); its `site/build.sh` pins the engine to a commit. No site has switched on `split`, `related`, `socialImages`, `code` or `SITE_BRANCHES` yet.

Checked with the branch at 2702189 against `main`: Moonkale, Sophia, LenticulumLM and mathstruct.github.io (no address missing, no link newly broken, no text changed; the 32 files that differ in name are bundles), Lenticulum.jl and the CT-ML Wiki at earlier commits of it, `tools/budget.sh` (at most 5.6 KB of script on a page). Not checked: FiniteFields, ModularEIT.jl, mage-game; Safari, Firefox, phones.

## Branches

| branch | state |
|---|---|
| `main` | what the sites build from (FiniteFields: from a commit of it) |
| `claude/sharp-cannon-8yw2cq` | notes since pull request 39 |

## Done last

- C2 ([[Backlog Done 2026-12]], [[Q-ADR-0010 Proofs, hints and solutions fold]]): proofs, hints and solutions fold, exercises are
  numbered and linked to as theorems are. No note uses them yet.
- C1 ([[Backlog Done 2026-12]], [[Q-ADR-0009 Theorems are callouts with an id]]): theorems with a number, and links that name them. The CT-ML Wiki (78)
  and Lenticulum.jl (16) have theirs in the new form, merged on 2026-12-23.
  Found by it: a link to a theorem in a table, without a text of its own, read as the note's title; fixed. Lenticulum.jl's
  four in *Formal Verification in Lean* have a text of their own, so they do not need the fix.
- C6 ([[Backlog Done 2026-12]]): each backlink with the words around the link. It changes every page with backlinks.
- C22 ([[Backlog Done 2026-12]], [[Q-SPEC-002 The Two Passes and the Index]]): the two-pass build. No site's output
  changes by it. [[Q-ADR-0008 Pass 1 renders, pass 2 fills in]] is accepted.
- C13 ([[Backlog Done 2026-12]]): in CI a build stops if a published URL would be gone. A site is checked in full
  from its second build with it on; the first compares only the notes, by the sitemap.
- A15 ([[Backlog Done 2026-12]]): a build lists the links to nothing published, and pages show them as text.
  mathstruct.org is live with it (its 12 links to `landing/` load); the other sites get it with their next
  build. The broken links of Moonkale, Sophia, Lenticulum.jl and LenticulumLM are fixed and
  merged (built: none left, no URL lost).
- A11 ([[Backlog Done 2026-12]], [[The Switch 2026-12-22]]): the six sites switched, each checked as
  deployed; `tools/sites/` and `ICOSAHEDRITE=1` removed.
- A13 ([[Backlog Done 2026-12]]): Quartz removed.
- ModularEIT.jl and mage-game, two sites outside the organisation, switched and are checked by the files
  they published (537 and 111 pages, none lost). mage-game's interface is in German.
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

0. The proofs of the CT-ML Wiki (39) and Lenticulum.jl (12) are in the form of C2, merged in both
   repositories. Proofs under a heading or not marked as
   one are left. The wiki's 461 solutions stand under their exercises, merged.
   Redirects keep the `#…` of a link since 2026-12-23 ([[Backlog Done 2026-12]]), so outside links to one solution arrive at it.
1. Daniel: whether the three sites that hold the engine at a commit with Quartz should switch too:
   `MathStruct/Instruments`, `MathStruct/wiki-template`, `MagierSpieleSchmiede/game-template`. They go on
   building as they are. wiki-template has a component of its own (`ReadingGuide`), for which the engine
   has no counterpart. They were found with GitHub's code search, which covers public default branches:
   a private repository that follows `main` with Quartz would now fail, with a message that says what to do.
3. Sections C–E (Daniel's specification v2, added 2026-12-17): what is open is in the [[Feature Backlog]]. Q-ADR-0014 to Q-ADR-0017 are accepted.

4. Flashcards ([[Backlog F Flashcards]]): [[Flashcards and Learning Data]] has the options; Q-ADR-0011 to
   Q-ADR-0013 ([[Decisions]]) are accepted (2026-12-23). F1, flashcards in the notes, is done ([[Backlog Done 2026-12]]); the CT-ML Wiki has 23 on its core definitions (2026-12-24). [[Q-SPEC-003 Items, Decks and Events]] is accepted, and F2 is done: a site
   publishes its items and decks. The CT-ML Wiki offers its 461 exercises; its theorems need
   ids first. F4, F6 and F8 are done: the app is in `MathStruct/Learning` ([[Backlog Done 2026-12]]), for
   `learning.mathstruct.org`. Open: whether phones keep the history over more than a week, on an iPhone above all (Firefox on Android 13 passed the first day; the trial is at `/trial.html` there, begun 2026-12-23).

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

- mage-game's `preview` branch still has the old `build.sh`; it needs a push from `master` before its next
  use.
- The CT-ML Wiki's repository: GitHub runs its own Pages build of `master` beside the deploy workflow,
  so the site's Pages source may not be "GitHub Actions"; whichever ends last is published. Daniel
  has to look at the setting.
- mathstruct.org's `projects/sophialang` links to a note of Sophia that moved from `vault/Design/` to
  `vault/Research/` (Minimal Binaries).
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
- Sections C–E are not specified beyond Daniel's v2 list: card format and edge types
  want a `Q-SPEC` before D1 starts; their costs are expectations.
