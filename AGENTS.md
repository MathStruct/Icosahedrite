# AGENTS.md

Instructions for AI coding agents working in this repository. Humans: everything here applies to
you too; [MATHSTRUCT.md](MATHSTRUCT.md) explains what the repository is.

## Read this first

`vault/Project/Status.md` says where the work stands: the branch, what is next and with which
facts, what is open. Read it after this file; update it before a session ends.

This repository is the engine that builds every MathStruct site (mathstruct.org and the project
sites listed in `MATHSTRUCT.md`). A change here reaches all of them on their next build, so a
change that breaks one site breaks it in production. Treat a claim in a note as unverified unless
a build, a test or a measurement in the repository backs it; when you find something wrong, fix it
or say so plainly.

## The repository

| where         | what                                                                                                                                                                                                                                                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `quartz/`     | Quartz 4 with MathStruct's plugins and fixes (`MATHSTRUCT.md` lists them)                                                                                                                                                                                                                                                                                                    |
| `engine/`     | icosahedrite, the engine rebuilt on Astro (Q-ADR-0003, backlog section A); its own `package.json`; a site is built with it once it has a `site.config.ts`                                                                                                                                                                                                                    |
| `mathstruct/` | the shared preset (`config.ts`, `layout.ts`), the wordmark, and `site.sh`, which builds one site with either engine                                                                                                                                                                                                                                                          |
| `site/`       | the configuration of this repository's own site, built from `vault/`                                                                                                                                                                                                                                                                                                         |
| `docs/`       | upstream Quartz's documentation; CI builds it with the preset as a smoke test                                                                                                                                                                                                                                                                                                |
| `tools/`      | `survey.ts` (what a vault uses), `parity.ts` (URLs, links and bytes per page of a built site; two builds compared), `budget.sh` (the size budget of the new engine's pages), `baseline.sh` (builds sites with an engine checkout, Quartz or with `ICOSAHEDRITE=1` the new engine, and runs both), `sites/` (the sites' configurations for the new engine, until they switch) |
| `vault/`      | this project's own notes: `Project/` (status, decisions, problems, specifications, the feature backlog) and `templates/`                                                                                                                                                                                                                                                     |

`vault/Start Here.md` gives the conventions; read it before writing a note.

## Requirements every change keeps

These are decided (`vault/Project/Decisions/Q-ADR-0002 Static, small and not bound to Obsidian.md`):

- **Static.** The output is files on GitHub Pages: no server, no runtime service the site needs
  to work. Third-party embeds (giscus comments) are optional and the page works without them.
- **Small and fast.** Every byte a page downloads needs a reason. JavaScript, CSS and fonts are
  loaded by the pages that use them; heavy features (graph, diagrams, search index) load on demand.
  Size changes are measured, not guessed (see the budget in `vault/Project/Specifications/Q-SPEC-001 What a Site Relies On.md` §6).
- **For all sites.** A feature is an option of the preset, not a fork for one site.
- **Not bound to Obsidian.** The engine supports the markdown syntax the MathStruct vaults use;
  it does not chase Obsidian's behaviour beyond that. Moonkale is the editor.

## Working conventions

**Gates.** Before a commit: `npx tsc --noEmit`, `npx prettier --check .`, `npm test`, and
`npx quartz build -d docs`; in `engine/`: `npm run check`, `npm test`, `npm run build` (CI runs
the same, `.github/workflows/mathstruct.yaml`, and `tools/budget.sh` with one real site: run it too
after a change to the new engine's scripts, styles or shell). A change to the new engine's output is compared
with the Quartz builds of the sites (`ICOSAHEDRITE=1 tools/baseline.sh`, then `tools/parity.ts
compare`), and every difference is either fixed or explained by an open backlog row. A change to
rendering is also tried on at least one real site: `QUARTZ_DIR=<this checkout> site/build.sh`
(`ICOSAHEDRITE_DIR` on a site that has switched) in that site's repository, and its output compared with a build from `main` by `tools/parity.ts
compare` (no URL may go missing, no link newly break). Say which sites were built and which were
not.

**Feature backlog.** `vault/Project/Feature Backlog/` is kept current without being asked:
`Feature Backlog.md` is the index (conventions, the dependency graph), each section has its own
note, and done rows go to the month's `Backlog Done <yyyy-mm>.md`. A row moves to the done note
with the commit that implements it.

**Problems, decisions, specifications.** A defect that needs a decision or crosses several files
gets a problem note (`QP-nnn`) and a line in the Problem Log. A choice between real options gets
an ADR (`Q-ADR-nnnn`), `proposed` until Daniel accepts it. A contract other code or sites rely on
gets a specification (`Q-SPEC-nnn`). Use the templates in `vault/templates/`.

**Say what you did not check.** A commit message or a note that reports results ends with what
was not run or not read.

**Branches.** `main` is what every site builds from. Work happens on a branch and reaches `main`
by pull request; do not push to `main` unless asked.

**Commits.** A task ends with a commit once its gates pass, with `Status.md` and the backlog
updated in the same commit. A task whose gates fail is not committed; say so instead.
