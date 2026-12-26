#overview

> Section C of the [[Feature Backlog]]: improvements to what a site shows and how it is built,
> beyond parity with Quartz: theorem environments and cross-page references, a shared macro
> preamble, bibliography, contextual backlinks, one popover layer, dual-format math and diagrams,
> and branch previews. They rest on the two passes of [[Q-SPEC-002 The Two Passes and the Index]] (C22, done). Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, its
> section 0 and section C; row ids follow that specification);
> [[Q-ADR-0002 Static, small and not bound to Obsidian]]; [[Q-SPEC-001 What a Site Relies On]].

The specification's rows are done. C24 to C27 come from the review of Quartz 5 ([[Quartz 5 Reviewed]]).

The specification's costs were expectations. Daniel named
the top priorities by impact per byte: C1, C6, C10, C19, C21 (**high** below). The others' priority
follows the phase the specification puts them in (phase 2 **medium**, phase 5 **low**); the
phases are in [[Feature Backlog]], *Proposed order*.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| C24 | The build reports links whose `#…` their page does not have; headings with `--` or `:` are found as Obsidian writes the link | proposed | — | medium | none | [[Quartz 5 Reviewed]]: two such links in the CT-ML Wiki, which nothing told |
| C25 | Embeds: ids made unique, an embedded section with its own footnotes, a note embedded twice; a block and a heading of one name told apart | proposed | — | low | none | [[Quartz 5 Reviewed]]: a footnote in an embedded section leads to a wrong one |
| C26 | A canonical address on each page, and small grey text with the contrast that WCAG AA asks for | proposed | — | medium | about 60 bytes a page | [[Quartz 5 Reviewed]]: 2.4 to 1 where 4.5 is asked for |
| C27 | Local fonts of the same measure until the site's have arrived, so that text does not move | proposed | — | low | under 1 KB of CSS, once | [[Quartz 5 Reviewed]]: a layout shift of 0.15 on a page with formulas when fonts are late |
