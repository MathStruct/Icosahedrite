#design

> **Status: accepted (2026-12-22, Daniel; proposed by Claude the same day, built with A8).** Related: [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-ADR-0005 The page shell without scripts]], [[QP-001 Every page downloads every feature]].

> Sources: [[Client Features 2026-12-22]]; Quartz's scripts (`quartz/components/scripts/`); `engine/src/client/`, `engine/src/lib/transformers/mermaid.ts`.

## Context

A8 brings what a reader can do on a page: navigation, theme, search, graph, previews, diagrams. In
Quartz these are one 214 KB script on every page. The backlog planned Astro's client router for
navigation and Mermaid in the browser; C16 asked whether prefetching would do instead.

## Options

**Navigation.**

1. Astro's client router: swaps pages without a reload; 5.9 KB gzipped on every page, more than all
   other scripts of a page together, and every script has to be run again after each swap.
2. The browser's own navigation, with *speculation rules*: the page a mouse rests on is fetched
   before the click. A few lines of JSON, no script.

**Mermaid.** The library in the browser, on pages with diagrams, or SVG at build time, which
Mermaid 13 can do without a browser.

**The graph.** Quartz's (Pixi and D3, drawn on every page), or a canvas of our own with `d3-force`,
loaded when a reader opens the graph.

**Link previews.** Quartz's whole-page preview now, or none until C19's popover layer.

## Decision

Accepted, and built this way:

- navigation is option 2; no view transitions;
- Mermaid diagrams are SVG made by the build, in the site's colours for both themes. A diagram that
  does not parse stays as its source and the build reports it;
- the graph is a closed panel. Opened once, it stays open on every page; its button and Ctrl+G show
  the whole site;
- a link's page is previewed as in Quartz, by a script loaded with the first preview. C19 replaces
  its content where it has something better;
- the search uses each site's own Pagefind index and the reader published with it, so two sites may
  have different versions of Pagefind;
- a callout that folds is a `<details>`.

## Consequences

- A page loads 3.2 KB of script (median), and everything works after an ordinary page load, so no
  script needs to know about a router. A later split frame (D4) has no router to build on.
- Firefox and Safari may not know speculation rules; there a page is fetched on the click.
- Reader mode lasts until the tab is closed; Quartz forgets it on a reload.
- The graph is not in sight until a reader opens it once. It no longer colours the notes already
  visited.
- A page with a diagram has its SVG, 1–5 KB, and Mermaid's layout is version 13's, not that of
  Quartz's 11.4: lines and boxes stand elsewhere. The source can no longer be copied from the page.
- Until all sites have switched, the search of a switched site finds nothing on the others: a Quartz
  site has no Pagefind index.
