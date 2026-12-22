#overview

> Section A of the [[Feature Backlog]]: the engine rebuilt on Astro, beside Quartz in this
> repository, checked against the Quartz builds, and the sites switched one by one. Open rows
> only; done rows are in [[Backlog Done 2026-12]]. Status, priority, ids and *needs* are explained in [[Feature Backlog]], which also holds
> the dependency graph.

> Sources: [[Q-ADR-0003 Rebuild the engine on Astro]] (accepted 2026-12-17); [[Baseline 2026-12-17]]; [[Q-SPEC-001 What a Site Relies On]]; [[QP-001 Every page downloads every feature]]; Daniel, 2026-12-17.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| A11 | Switch the sites, each by one commit in its repository: `site.config.ts` (from `tools/sites/`) for its two Quartz files, and the renamed variables of `build.sh` ([[Q-ADR-0004 The engine's name]]); undone by reverting it ([[Q-ADR-0007 One configuration file per site]]). The commits are made and compared ([[The Switch 2026-12-22]]); Sophia and Moonkale are merged. To do: merge the others in the order LenticulumLM, Lenticulum.jl, CT-ML Wiki, mathstruct.org, after the fix of Moonkale's `sophia/` dates is on `main`; look at each deployed site; then remove `tools/sites/`. Until the last has switched, a switched site's search finds nothing on the others, which have no Pagefind index | in progress | — | high | — | the goal |
| A12 | mathstruct.org's `landing/` (front page, about, project pages) built by the engine, so the organisation site has one stack | proposed | A11 | medium | none | two stacks today ([[Q-ADR-0003 Rebuild the engine on Astro]]) |
| A13 | Retire Quartz: tag the last Quartz commit, remove `quartz/` and upstream's docs, stop writing `static/contentIndex.json` (only Quartz sites' search fetches it), rewrite `MATHSTRUCT.md`, rename per [[Q-ADR-0004 The engine's name]] | planned | A11 | low | none | one engine to maintain |
| A15 | Unresolved links: the build lists every link whose target is not in the build, per note, and the page renders it as marked text instead of a link to a 404 ([[QP-003 Links to missing notes are published silently]], option 1) | planned | — | medium | none | 78 such links on four sites today ([[Baseline 2026-12-17]]) |
| A16 | TikZ's fonts from the site, as woff2, instead of `node-tikzjax`'s stylesheet on jsDelivr: the last thing a page needs from another host | proposed | — | low | the fonts a diagram uses, on its page only | [[Q-ADR-0005 The page shell without scripts]] |
