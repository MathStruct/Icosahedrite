#overview

> Section C of the [[Feature Backlog]]: improvements to what a site shows and how it is built,
> beyond parity with Quartz: theorem environments and cross-page references, a shared macro
> preamble, bibliography, contextual backlinks, one popover layer, dual-format math and diagrams,
> and branch previews. They rest on the two passes of [[Q-SPEC-002 The Two Passes and the Index]] (C22, done). Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*, its
> section 0 and section C; row ids follow that specification);
> [[Q-ADR-0002 Static, small and not bound to Obsidian]]; [[Q-SPEC-001 What a Site Relies On]].
> Daniel, 2027-01-01 (the two reviews of Icosahedrite).

The specification's rows are done. C24 to C27, from the review of Quartz 5 ([[Quartz 5 Reviewed]]), are done too ([[Backlog Done 2026-12]]), and so is C28, a phone's bar that makes room for the text (Daniel, 2026-12-27).

The specification's costs were expectations. Daniel named
the top priorities by impact per byte: C1, C6, C10, C19, C21 (**high** below). The others' priority
follows the phase the specification puts them in (phase 2 **medium**, phase 5 **low**); the
phases are in [[Feature Backlog]], *Proposed order*.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| C34 | Resolve notation in the section where it appears and index it both ways | proposed | D8 | medium | links and an optional index | C5 links a shared macro. The same letter can denote two maps on one page, and one map have several names |
| C35 | Let a site offer ways to read a page, opening different sections first for a student, programmer or researcher | proposed | — | low | controls, CSS and a small preference script where offered | keep one address and one copy of the text while giving each reader a useful starting point |
| C36 | Measure the first search, graph and preview and the cost of following a second link | proposed | — | high | none, in the test browser only | A10 checks what loads before a click. Deferring a large file can still leave the first interaction slow |
| C37 | Compare a small neighbourhood fetched on request with the whole graph for the local panel | proposed | C36 | medium | none before opening, possibly fewer bytes after | a reader looking at one note's neighbours pays for every note |
| C38 | Compare keeping a few recent previews with retaining every parsed document, and try smaller excerpts for long pages | proposed | C36 | medium | no new initial data, possible repeat requests | a long reading session can retain many complete pages |

## What to measure after the page opens

C36 extends [[Q-SPEC-001 What a Site Relies On]] §6. Keep its limit of 10 KiB for gzipped scripts and
data before interaction on engine pages. Measure HTML, styles, fonts and images separately.
Compare the same pages with an empty cache and a warm one. Record requests, compressed bytes,
time until the requested result is usable and peak memory on a small vault and a large one.
Repeat on a phone or report the throttling used. Keep the cost of the build and the size of the
published directory beside the reader's figures.

- C37. `engine/src/client/graph.ts` fetches `static/graph.json` for both views. Try grouping
  nearby nodes in files. Count repeated edges on disk and the second download if the reader
  then opens the whole graph. Keep one file where it wins.
- C38. `engine/src/client/pageContent.ts` caches promises of parsed documents by URL. A bound on
  that cache may save memory but cost another parse on a return visit. Compare repeated hovers
  and a sequence of distinct pages. An excerpt must still show the right anchor, math and code.
  Include opening the full page beside the text in the comparison.

For C34, show the nearest definition, its domain and codomain where supplied, and the code that
uses it. For C35, try native disclosures first. Keep every section reachable by a direct link,
in print and without JavaScript. Folding text alone saves no download.
