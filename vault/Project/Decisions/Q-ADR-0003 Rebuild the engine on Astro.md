#design

> **Status: accepted (2026-12-17, Daniel; proposed by Claude the same day).** Related: [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-SPEC-001 What a Site Relies On]], [[Backlog A Astro Rebuild]].

> Sources: Daniel, 2026-12-17 (the question, and the acceptance: "Accept and start A1 A2"); code: `quartz/`, `mathstruct/`; MathStruct/MathStruct.github.io `landing/` (Astro 5.18); measured: [[QP-001 Every page downloads every feature]].

## Context

- Quartz fixes a page's structure: every page is the same shell with slots (`left`, `right`,
  `beforeBody`, `afterBody`). Pages of another shape (a front page, people pages, project pages)
  do not fit, which is why mathstruct.org already runs a second stack: its front page and
  promotional pages are an Astro 5 site in `landing/`, everything else Quartz.
- Quartz bundles every component's script into one file for every page: 726 KB (218 KB gzipped)
  on Quartz's own docs ([[QP-001 Every page downloads every feature]]). Fixing that inside
  Quartz means reworking its resource emitter.
- What MathStruct added to Quartz is mostly remark/rehype plugins (TikZ, tabs, Typst/LaTeX,
  translations, title heading, link fixes: about 2,700 lines in `quartz/plugins/transformers/`
  with upstream's), which run unchanged in any unified pipeline. Astro's markdown is that pipeline.
- MathStruct's Quartz has already diverged from upstream; upstream merges are occasional.

## Options

1. **Stay on Quartz** and work around it: restyle, add emitters for special pages, split the
   script bundle. Keeps upstream merges. The layout stays slot-based, and mathstruct.org keeps two stacks.
2. **Rebuild on Astro**, reusing the unified plugins: a content loader reads a vault and runs the
   pipeline over all of it (so wikilinks resolve across the vault), pages and layouts are Astro
   components, scripts load per page. One stack for mathstruct.org, free page design, no JavaScript
   by default. Costs: a rebuild, the end of upstream merges, and the risk of regressions across six
   sites.
3. **Another generator** (Eleventy, Hugo, a custom one). Hugo would lose the unified plugins;
   Eleventy and a custom one would keep them, without Astro's components, i18n routing and the
   existing landing site.

**Missed (added 2026-12-26):** Quartz 5 was out when this was decided (5.0 on 2026-03-14, 5.1 on 2026-11-09) and was not among the options.
The fork was of 4.5.2. Version 5 has page frames besides the slots, loads less on each page, and has its features in packages,
so two of the reasons above hold less for it. For it would have spoken upstream's fixes; against it a second stack beside
mathstruct.org's front page, its aim of matching Obsidian, and that our transformers needed moving into its plugins. What it has that
the engine could use is in [[Quartz 5 Reviewed]]. Going back would mean writing theorems, proofs, cards and code pages again
as its plugins.

## Decision

Option 2, accepted by Daniel on 2026-12-17, in phases ([[Backlog A Astro Rebuild]]):

1. a parity contract ([[Q-SPEC-001 What a Site Relies On]]) and a harness that compares two
   builds of the same site (URLs, links, titles, page weight);
2. the engine beside Quartz in this repository, behind the same `site/build.sh` interface;
3. sites switched one at a time, each with a parity report; Quartz kept at a tag for rollback;
4. the Quartz code removed once every site has switched.

## Consequences

- A site's `quartz.config.ts` and `quartz.layout.ts` are replaced by the new engine's
  configuration; `site/build.sh` keeps its arguments, so a site's switch is one commit.
- Upstream Quartz fixes no longer arrive by merge; this repository owns all of its code.
- The landing pages of mathstruct.org can move into the same engine.
- Version: the engine started (A3, 2026-12-17) on Astro 7.5, the current major then; Astro 5,
  named when this was decided, was the version of mathstruct.org's `landing/`, which moves to the
  engine with A12.
