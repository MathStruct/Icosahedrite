#overview

> Section C of the [[Feature Backlog]]: improvements to what a site shows and how it is built,
> beyond parity with Quartz: theorem environments and cross-page references, a shared macro
> preamble, bibliography, contextual backlinks, one popover layer, dual-format math and diagrams,
> branch previews, and the build's two passes they rest on. Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, its
> section 0 and section C; row ids follow that specification, C22 is its "two-pass build");
> [[Q-ADR-0002 Static, small and not bound to Obsidian]]; [[Q-SPEC-001 What a Site Relies On]].

The specification's costs are expectations: none of these rows is built or measured. Daniel named
the top priorities by impact per byte: C1, C6, C10, C19, C21 (**high** below). The others' priority
follows the phase the specification puts them in (phase 2 **medium**, phase 5 **low**); the
phases are in [[Feature Backlog]], *Proposed order*.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| C22 | The two-pass build: pass 1 reads every page, card (D1), macro preamble (C3), bibliography (C4) and symbol index (E1), and writes one frozen index (theorem numbers, resolved aliases and card ids, the typed-edge graph, contextual backlinks, co-citation scores, hover fragments); pass 2 renders every page from that index only. Today the engine renders every note, then expands embeds (`engine/src/lib/transformers/transclude.ts`): a second pass in part | planned | — | high | none (build time) | C1, C6, C7, D1 and E1 need knowledge of every page before any page is rendered |
| C1 | Theorem environments: `:::theorem` (and `lemma`, `definition`, `proposition`, `corollary`, `example`) numbered in pass 1; `[[note#thm:yoneda]]` renders as "Theorem 3.2 (Yoneda) in *Categories*"; optional `formalized:` (e.g. `Mathlib.CategoryTheory.Yoneda`) renders a small badge linking to the Lean declaration | planned | C22 | high | none (static HTML) | the largest gap of math garden engines |
| C2 | Proofs, hints and solutions as `<details>`/`<summary>`, with a structured exercise format for the wikis | proposed | — | medium | none (no JS) | collapsible without a script; as A8's folding callouts already are |
| C3 | One macro preamble for a site (or all sites): `macros.tex` for KaTeX or a Typst preamble, loaded for every note; macros may name the URL of their definition (for C5) and be expanded for copying (for C21) | planned | — | medium | none (build time) | the same notation on every page and site; today KaTeX's macros hold only within one page (`engine/src/lib/transformers/math.ts`) |
| C4 | Bibliography: BibTeX or Hayagriva sources, inline citations, a bibliography section per page; citations previewed by C19 | planned | C22 | medium | none; previews with C19 | Lenticulum.jl writes its `vault/Bibliography.md` by its own step today |
| C5 | Glossary of symbols driven by the macros of C3, not by scanning formulas: a macro with a definition URL links to it; a page may list "Notation used on this page" | planned | C3, C22 | medium | none | no false links from overloaded notation ($F$ as functor, field or CDF) |
| C6 | Contextual backlinks: each backlink with the sentence or block around the link, computed in pass 1 | planned | C22 | high | static HTML, a few hundred bytes per backlink (expectation) | why a page links here, not only that it does |
| C7 | Related by structure: co-citation and tag-overlap scores computed at build time | proposed | C22 | low | static HTML | finds related notes that do not link each other |
| C8 | Reading paths: a sequence declared in frontmatter gives prev/next links and a series index (wiki tracks, Lenticulum's docs) | proposed | — | medium | none | an order through a set of notes |
| C9 | Each page's one-hop local graph as inline SVG; the full graph loaded on demand only | proposed | C22 | low | the SVG per page (to be measured); saves the graph script on pages that only show the local graph | the graph without its script |
| C10 | Pagefind: facet filters (entity type, tags, status) on the index A6 introduces; lazy, chunked, typo-tolerant. The index itself is A6 | planned | C15, D1 | high | none beyond A6 | Daniel's top priorities; closes part of A6 |
| C11 | Feeds per folder (project) and per tag beside the site-wide one, with the full rendered content | planned | — | medium | none (files beside the pages) | readers follow one project or topic |
| C12 | Link-health report in CI: broken wikilinks, unresolved card ids (D1) and symbols (E1), orphan pages and dead ends, as a Markdown table in the job summary | planned | A15 | medium | none | extends A15 to the new entity types |
| C13 | URL-stability gate: CI runs `tools/parity.ts compare` against the last published build and fails when a public URL disappears or a link newly breaks | planned | A10 | high | none | the rule of `AGENTS.md`, enforced; strict on `main` only (C20) |
| C14 | Open Graph previews generated at build time: the title and the page's first formula or diagram | proposed | — | low | none for the page; one image per page on the server | shared links show the mathematics |
| C15 | `status: stub \| growing \| evergreen` in frontmatter, a small badge, and a Pagefind filter | proposed | — | medium | a few bytes of CSS | readers see how finished a note is |
| C17 | Site-wide font subsetting: KaTeX and Typst fonts cut to the glyphs used anywhere on the site, one subset for every page. Needs the fonts self-hosted; today KaTeX's stylesheet and fonts come from another host, which the baseline does not count | proposed | — | medium | saves most of the math fonts' bytes (to be measured) | smaller fonts that stay cached across pages |
| C18 | Print stylesheet: page breaks around theorem environments, proofs and diagrams | proposed | — | medium | a few hundred bytes of CSS, print only | a page prints as lecture notes |
| C19 | One popover layer: a lazy script of about 1–2 KB with the Popover API and CSS anchor positioning previews theorems (C1), citations (C4), cards (D1) and symbols (E1) from static fragments or a chunked index written in pass 1. Replaces the link previews of A8 (`engine/src/client/preview.ts`, 0.9 KB, whole pages) where it covers them; browsers without anchor positioning need a fallback (support not checked) | planned | C22 | high | ~1–2 KB lazy, plus fragments fetched on hover (expectation) | readers look up a reference without losing their place |
| C20 | Branch previews: `main` builds to `/`, chosen branches (`wip/*`, `draft/*`, open pull requests) to `/b/<branch>/` with a `branches.json` manifest; a header switch (~0.5 KB) goes to the same slug on another branch, or that branch's index; branch builds carry a banner, `noindex` and their own Pagefind index; C13 strict on `main`, C12 as a summary on branches; CI caches `main` and rebuilds pushed branches. Built by each site's CI from its vault's branches | proposed | A9, C10, C12, C13 | medium | ~0.5 KB on branch builds | drafts reviewed as published pages without touching `main` |
| C21 | Dual-format math and diagrams with copy: formulas as LaTeX, Typst or both (one converted from the other with `tex2typst` or `mitex`, quality not checked); diagrams as TikZ, CeTZ or both, rendered to SVG at build time and cached by content hash; the sources kept in `data-tex`, `data-typst`, `data-tikz`, `data-cetz` (or a `<template>`); a copy button (~0.5 KB delegated script) copies the source, the preferred format remembered in `localStorage`, the other one pill away; optionally a macro-expanded copy (C3) | planned | — | high | ~0.5 KB script; the sources in the page (to be measured) | formulas and diagrams reused in papers without retyping |
