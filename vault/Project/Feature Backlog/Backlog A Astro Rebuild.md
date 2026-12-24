#overview

> Section A of the [[Feature Backlog]]: the engine rebuilt on Astro, checked against the
> Quartz builds, and the sites switched one by one; Quartz is retired (A13). Open rows
> only; done rows are in [[Backlog Done 2026-12]]. Status, priority, ids and *needs* are explained in [[Feature Backlog]], which also holds
> the dependency graph.

> Sources: [[Q-ADR-0003 Rebuild the engine on Astro]] (accepted 2026-12-17); [[Baseline 2026-12-17]]; [[Q-SPEC-001 What a Site Relies On]]; [[QP-001 Every page downloads every feature]]; Daniel, 2026-12-17.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| A12 | mathstruct.org's `landing/` (front page, about, project pages) built by the engine, so the organisation site has one stack | proposed | — | medium | none | two stacks today ([[Q-ADR-0003 Rebuild the engine on Astro]]) |
