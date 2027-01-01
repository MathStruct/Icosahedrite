#overview

> Section A of the [[Feature Backlog]]: the engine rebuilt on Astro, checked against the
> Quartz builds, and the sites switched one by one; Quartz is retired (A13). Open rows
> only; done rows are in [[Backlog Done 2026-12]]. Status, priority, ids and *needs* are explained in [[Feature Backlog]], which also holds
> the dependency graph.

> Sources: [[Q-ADR-0003 Rebuild the engine on Astro]] (accepted 2026-12-17); [[Baseline 2026-12-17]]; [[Q-SPEC-001 What a Site Relies On]]; [[QP-001 Every page downloads every feature]]; Daniel, 2026-12-17.
> Daniel, 2027-01-01 (the two reviews of Icosahedrite).

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| A17 | Run the existing comparisons on a schedule across the sites in MATHSTRUCT.md, with a report by site | proposed | — | high | none, CI builds both versions | the size check on one outside site misses losses of URLs or links on the others |
| A18 | Offer tested Git tags and short notes on changes to options and migration, independently of npm | proposed | A17 | medium | none | give sites a known revision to hold or return to without reopening G4 |
| A19 | Inventory the remaining checkout names and migrate site scripts, caches and ignore rules together where useful | proposed | — | low | none | a new site should not have to know why its engine lives in `.quartz/` |

## Checks across sites

For A17, hold each site's content and code fixed and vary only the engine. Run `tools/baseline.sh`,
`tools/parity.ts compare` and the size check. List sites that could not be built separately from
regressions. Keep the smaller pull request check. Count runner time and cache space before choosing
how often to run the full set.

For A18, try a monthly tag when the comparisons pass. Record the last passing commit and how to
pin it. For A19, keep older pinned builds working and keep the attribution in the README.
