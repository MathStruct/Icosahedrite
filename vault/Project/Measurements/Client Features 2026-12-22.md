#measurement

> The six MathStruct sites built with the new engine after A8 (client features): a page loads
> 3.2 KB of script instead of 214 KB, and search, graph and previews load when they are used. Of
> the pages' content only the 28 with Mermaid diagrams changed since A7.

> Sources: measured 2026-12-21 and 2026-12-22 in a Linux container (Node 22) as in [[Page Shell 2026-12-21]]; the features tried and page loads measured with throwaway scripts in Chromium (not in the repository). code: `engine/src/client/`, `engine/src/components/`, `engine/src/lib/transformers/mermaid.ts`, `tools/parity.ts`.

## Bytes per page

Gzipped medians, Quartz → A7 → A8; *static* is the HTML with its scripts and stylesheets.

| site | static | script |
|---|---|---|
| CT-ML Wiki | 239 → 21 → 25 KB | 214 → 1.3 → 3.7 KB |
| Lenticulum.jl | 239 → 17 → 21 KB | 214 → 1.3 → 3.2 KB |
| LenticulumLM | 238 → 13 → 16 KB | 214 → 1.3 → 3.2 KB |
| Moonkale | 236 → 11 → 14 KB | 214 → 1.3 → 3.2 KB |
| Sophia | 236 → 11 → 14 KB | 214 → 1.3 → 3.2 KB |
| mathstruct.org | 42 → 20 → 20 KB | 4.6 → 1.3 → 3.1 KB |

What a reader then uses, on the CT-ML Wiki and Moonkale (Quartz has loaded all of it, and a content
index of 679 and 1,331 KB, with the page):

| used | loaded |
|---|---|
| the search opened | 18 KB |
| the first word typed | 164 and 176 KB: Pagefind's program, parts of the index, twelve results, the first one's page |
| the graph opened | 25 and 30 KB, of it 17 and 23 the site's graph |

The indices of the other sites come on top with the first word; their size was not measured. Astro's
client router would be 5.9 KB on every page ([[Q-ADR-0006 Client features without a router]]).

Mermaid: the 30 diagrams of the vaults of Moonkale and Lenticulum.jl take 9 ms each to render and
are 0.9–5.1 KB gzipped (in Mermaid's default theme). None failed on the six sites.

The graph of the CT-ML Wiki (474 notes, 5,584 links) while it settles, without a GPU: 15 frames a
second, Quartz's 3.

## The comparison

`tools/parity.ts compare`: against Quartz no URL and no file missing, no link newly broken on any
site. Against the builds of A7 the content differs on 28 pages, those with Mermaid diagrams (26 on
Moonkale, 2 on Lenticulum.jl): Quartz's page has the diagram's source, the new one the drawing.

In Chromium, on the CT-ML Wiki and Moonkale: the theme is kept over a reload and follows the system
again when it is the system's; reader mode is kept on the next page; the table of contents marks
what is reached; tabs switch and code is copied; a preview shows at a link, stays while the mouse is
on it and goes with it; the search finds this site's and the other sites' notes, by words and by
`#tag`, with the keyboard alone; the graph opens, stays open on the next page, and a node leads to
its page; a diagram is enlarged in light and dark; a page a mouse
rests on is fetched once, and not again on the click; without scripts there are no dead buttons and
all tabs show. On a phone (390 pixels) the search works and nothing is wider than the screen.

Found on the way: formulas cannot be copied as LaTeX on any site today. Quartz loads KaTeX's
`copy-tex` for it, but writes formulas without the MathML that script needs. The new engine leaves
the script out; C21 is to bring copying.

## Not measured

- Firefox and Safari; screen readers; touch on the graph.
- The search over the sites as they are served, from other hosts and with slow connections.
- Most diagrams by eye (one was looked at).
