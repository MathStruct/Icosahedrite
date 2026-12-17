#overview

> Section A of the [[Feature Backlog]]: the engine rebuilt on Astro, beside Quartz in this
> repository, checked against the Quartz builds, and the sites switched one by one. Open rows
> only. Status, priority, ids and *needs* are explained in [[Feature Backlog]], which also holds
> the dependency graph.

> Sources: [[Q-ADR-0003 Rebuild the engine on Astro]] (proposed); [[Q-SPEC-001 What a Site Relies On]]; [[QP-001 Every page downloads every feature]]; Daniel, 2026-12-17.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| A1 | Survey all six vaults (CT-ML Wiki, LenticulumLM, Sophia, Moonkale added to the two in [[Q-SPEC-001 What a Site Relies On]] §3): syntax counts, frontmatter keys, attachments, note counts, the longest build; a script in `tools/` so the survey can be rerun | planned | — | high | none | the rebuild supports what the vaults use, so it must be known first |
| A2 | Parity harness: a script that builds a site with two engines (or reads two output folders) and reports URLs missing or added, broken internal links, changed titles, and gzipped bytes per page by kind (HTML, JS, CSS, data, fonts); run on every site for the baseline | planned | — | high | none | turns "nothing broke" into a report; gives the baseline of [[QP-001 Every page downloads every feature]] for the real sites |
| A3 | Engine skeleton in `engine/` (Astro 5, static output): a content loader that reads a vault, runs a unified pipeline over every note with the whole vault's slugs known (wikilinks resolve across the vault), and renders note pages at the URLs of [[Q-SPEC-001 What a Site Relies On]] §4 | planned | A1, Q-ADR-0003 accepted | high | none | the base everything else ports onto |
| A4 | The markdown pipeline: the syntax of §3, reusing the plugins in `quartz/plugins/transformers/` (TikZ with its cache, tabs, Typst/KaTeX/MathJax chain, translations, title heading, table of contents, syntax highlighting, descriptions, dates from git) | planned | A3 | high | KaTeX CSS only on pages with math | the content must render as it does today |
| A5 | List pages and redirects: folder pages, tag pages, alias redirects, 404 | planned | A3 | high | none | §4.3 |
| A6 | Feeds and indexes: sitemap, RSS, CNAME, favicon, static and attachment copying; the search index (Pagefind, chunked) replacing `contentIndex.json` for search, with other sites' indexes for `searchSites` | planned | A3 | high | search index loaded on first search, in chunks | §5; the content index is the second-largest download today |
| A7 | Layout and components as Astro components: page shell, sidebar with wordmark and page title, breadcrumbs, content meta and bylines, language switch, table of contents, backlinks, tag list, recent notes, explorer, footer, comments; the theme of `quartz/styles/mathstruct.scss` | planned | A3 | high | CSS split by component | the look stays; the page structure becomes free |
| A8 | Client features: navigation without reload (Astro's client router), dark and reader mode, link previews, search UI, graph (loaded on first open), Mermaid (loaded on pages with diagrams), callout folding, copy buttons, current heading in the table of contents | planned | A7 | high | each feature's script on the pages that use it | §6 |
| A9 | The site interface: `mathstruct/site.sh` builds with the new engine from the same `SITE_DIR`, `.tikz-cache/` and `static/`; the site configuration of §2 (kept or rewritten once, see the open point of [[Q-SPEC-001 What a Site Relies On]]) | planned | A4, A5, A6, A8 | high | none | a site switches with one commit |
| A10 | The size budget of [[Q-SPEC-001 What a Site Relies On]] §6 checked in CI on the docs build and one real site | planned | A2 | medium | none | keeps the engine small after the rebuild |
| A11 | Switch the sites, one at a time, each with a parity report and a rollback by `QUARTZ_REF`: this vault's site (A14), Sophia, Moonkale, LenticulumLM, Lenticulum.jl, CT-ML Wiki, mathstruct.org | planned | A9, A10 | high | — | the goal |
| A12 | mathstruct.org's `landing/` (front page, about, project pages) built by the engine, so the organisation site has one stack | proposed | A11 | medium | none | two stacks today ([[Q-ADR-0003 Rebuild the engine on Astro]]) |
| A13 | Retire Quartz: tag the last Quartz commit, remove `quartz/` and upstream's docs, rewrite `MATHSTRUCT.md`, rename per [[Q-ADR-0004 The engine's name]] | planned | A11 | low | none | one engine to maintain |
| A14 | Publish this vault as a site (`mathstruct.org/quartz/`, later under the new name), built by this repository's CI | proposed | — | low | none | the project's records readable like the other projects' |
