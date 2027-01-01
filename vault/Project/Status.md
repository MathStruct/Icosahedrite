#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2027-01-01. The two reviews are in [[Feature Backlog]] as proposals (A17–A19, C34–C38, D8–D19 and E15–E20). The costs are expectations. For the integration with [Moonkale #193](https://github.com/MathStruct/Moonkale/pull/193), start with the shared tests (D18, WP-86), then reference resolution (D19, WP-87). See [[Backlog D Cards and the Split Layout]]. No engine change.

C33, columns that fold, merged in pull request 63. Before it, C30 to C32, E14 and E11 are merged (pull requests 59 to 62), and so is Lenticulum.jl's pull request 279, whose site offers English, German and Chinese; it has no German translation yet. E11, Rust for the option `code`, is done. No site has it switched on: Sophia, Moonkale and instruments need the option `code` in their `site.config.ts` (instruments is still configured for Quartz). Before it, E14, source files that open beside the page, is done ([[Q-ADR-0026 Source files open beside the page]], accepted). Before it, C31, kinds, directions and prominence in the graph, is done ([[Backlog Done 2026-12]]). Before it, C30, a faster graph of the whole site, is done ([[Backlog Done 2026-12]]); not tried on a machine with a GPU. Before it, G5, the documentation for users of the engine ([[Documentation/index|Documentation]]), and C29, code shown as it is written, are done ([[Backlog Done 2026-12]]). Not tried: the workflow for GitHub Pages on *Publishing a Site*, as a whole. Before it, D6, other pages and the statements a page relies on beside it (option `panes`), is done ([[Q-ADR-0025 Pages beside the page]], accepted). Before it, C28, the bar of a phone that goes while one reads on, is done and merged ([[Backlog Done 2026-12]]). Before it, C25, embeds, and C27, text that hardly moves while fonts load, are done and merged ([[Backlog Done 2026-12]]). Before them, C24, links to headings that are not there, and C26, canonical addresses and contrast, are done ([[Backlog Done 2026-12]]). Before it, E10, a page for each Lean file, is done ([[Q-ADR-0024 A page for each Lean file]], accepted); live on Lenticulum.jl since 2026-12-27 (its pull request 243). Quartz 5 is reviewed ([[Quartz 5 Reviewed]]): its four rows are done, and two faults it led to are fixed (a frontmatter `---js` ran as code; wide formulas shrank pages on phones). Before it, E2, Documenter's pages read by the engine, is done ([[Q-ADR-0023 The engine reads Documenter's pages]], accepted). Before it, E9, statements and their formalizations, is done ([[Q-ADR-0022 Formalizations are kept in one table]], accepted); it is live on Lenticulum.jl. Before it, E8, names that lead to their code, is done ([[Q-ADR-0021 A name alone leads to its code]], accepted). Before it, every row worth doing then was done; the last was E7, examples that run ([[Q-ADR-0019 Examples run at build time and their results are committed]], accepted). Before it, F11 (the learning app runs program cards, live), Dependabot's updates and those for known vulnerabilities (pull request 41, deployed).

Next, asked for by Daniel on 2026-12-28: TypeScript (E12) and sophialang (E13) for the option `code`; the facts and what is to decide are in [[Backlog E Code and Markdown]].

Before that: section G, the engine for everyone ([[Q-ADR-0020 One engine for everyone with a MathStruct preset]], accepted). G1, the preset, G2, colours and fonts, and G3, the command, are done. G4, the npm package, was put off by Daniel on 2026-12-25; the engine is used from a checkout, as Quartz is. What else is open and why: F7 waits for something the web app cannot do; `panes` (D6) is on in the preset, so each MathStruct site has it from its next build; none was started for it, and those with a pinned engine get it when that is moved. F10 is merged in Moonkale (pull request 67). Lenticulum.jl has `code` on since 2026-12-26 (its pages named `_…` were left out by GitHub Pages until the engine wrote `.nojekyll`); no site has switched on `split`, `related`, `socialImages`, `examples` or `SITE_BRANCHES` yet. Major versions not taken: rehype-typst 0.7, globby 17, js-yaml 5, KaTeX 0.19, Shiki 4, TypeScript 7; `npm audit` names 12 findings in the engine, all in packages only the build uses, which need two of them.

Checked for E7: the CT-ML Wiki, LenticulumLM and Sophia built with `main` and with the branch. Not checked: the other sites, a Julia package, Safari, phones.

## Branches

| branch | state |
|---|---|
| `main` | what the sites build from (FiniteFields, wiki-template and Moonkale: from a commit of it) |
| `docs/research-graph-backlog` | the two reviews in the backlog |

## Done last

- C32 ([[Backlog Done 2026-12]], [[Q-ADR-0027 The chosen language is kept in the browser]], accepted): the language of a page is chosen at its
  upper right, with the option `languages`. Lenticulum.jl has it on and is deployed.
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
- Lenticulum.jl has switched from Documenter.jl on 2026-12-26 by [pull request 234 there](https://github.com/MathStruct/Lenticulum.jl/pull/234); all old addresses answer. LenticulumLM
  did the same by its pull request 4: `docs/src` is staged as `api/dev/`, `redirects_api.py` writes redirects at Documenter's `api/dev/<page>/`, `docs/make.jl`
  only runs the tutorials. Pages staged as `<page>/index.md` would be folder pages, which have no table of contents and no backlinks.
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
