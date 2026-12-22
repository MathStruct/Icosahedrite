#open-problem #measurement

> **Status: solved (2026-12-22): option 2, on the sites since they switched (A11). A page loads at most 10 KB of script and data, checked in CI (A10).** Related: [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-ADR-0003 Rebuild the engine on Astro]], [[Q-SPEC-001 What a Site Relies On]] §6.

> Sources: measured 2026-12-17 on commit 4e13764: `npx quartz build -d docs` with the preset (84 HTML pages from 76 files, built in 7.6 s); sizes with `stat` and `gzip -9`. code: `quartz/components/renderPage.tsx` (`pageResources`), `quartz/plugins/emitters/componentResources.ts`.

**Problem.** A page of Quartz's docs, built with MathStruct's preset, loads:

| resource | raw | gzipped | when |
|---|---|---|---|
| `postscript.js` (all component scripts: graph with Pixi, FlexSearch, explorer, popovers, giscus loader, SPA router, …) | 725,520 B | 217,649 B | every page |
| `static/contentIndex.json` (every page's text, links and tags) | 175,221 B | 50,109 B | every page, at load (`fetchData` in `renderPage.tsx`) |
| `index.css` | 45,755 B | 9,459 B | every page |
| `index.html` (the front page itself) | 42,256 B | 13,642 B | |
| KaTeX CSS and its fonts, `copy-tex.min.js`, TikZJax `fonts.css` (jsDelivr) | not measured | | every page, with or without math or diagrams |
| Google Fonts CSS for Inter Tight, Inter, JetBrains Mono | not measured | | every page |

So a reader of a plain text note downloads about 280 KB gzipped of scripts and data before the
note's own HTML, and the content index grows with the vault.

**On the six sites** ([[Baseline 2026-12-17]], five pages each, loaded in Chromium): the same
214 KB of script on every Quartz page, and a content index of 27 KB (LenticulumLM), 568 KB
(Sophia), 679 KB (CT-ML Wiki), 1.3 MB (Lenticulum.jl, Moonkale) gzipped, fetched by every page.
A page totals 0.26 MB (LenticulumLM) to 2.5 MB (Moonkale's front page) gzipped, before fonts and
CDN styles. mathstruct.org's Astro pages, for comparison, load 146 KB and no script.

**Options.**
1. Inside Quartz: split `componentResources` so each component's script is its own file loaded
   on demand; fetch the content index lazily; include KaTeX/TikZ CSS only on pages that use them.
2. In the rebuild ([[Q-ADR-0003 Rebuild the engine on Astro]]): Astro bundles per page and ships
   no script by default; search through a chunked index (Pagefind) instead of the whole content
   index; graph and Mermaid as dynamic imports.

**Leaning.** Option 2 (the rebuild is accepted), with the numbers above as the baseline the new
engine must beat ([[Backlog A Astro Rebuild]], A10). The content index is the larger half on
every site but the smallest, and search, the graph and the explorer read it; fetching it only when
search or the graph is first used, with the explorer's tree written at build time (B3), would cut
most of it while the sites stay on Quartz. Not measured: transfer with HTTP caching across pages, the CDN resources.
