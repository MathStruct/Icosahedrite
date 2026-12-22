#measurement

> The six MathStruct sites built with the new engine after A7 (layout and components) and compared
> with their Quartz builds: the same breadcrumbs, contents, tags, backlinks, listings, footers and
> comment threads on every page but for the differences explained below, and a plain note loads
> 1.3 KB of script instead of 214 KB and the content index.

> Sources: measured 2026-12-21 in a Linux container (Node 22) as in [[Feeds and Search 2026-12-21]], both builds weighed anew; the parts of the shell compared page by page, page loads and screenshots with throwaway scripts in Chromium (not in the repository). code: `engine/src/layouts/Page.astro`, `engine/src/components/`, `engine/src/lib/shell.ts`, `engine/src/lib/tree.ts`, `tools/parity.ts`.

## Bytes per page

Gzipped, Quartz → engine; *static* is the HTML with its scripts and stylesheets. The engine's pages
do not have A8's features yet (search, graph, previews, theme button), whose scripts will be added.

| site | HTML, median | static, median | static, largest | script, median |
|---|---|---|---|---|
| CT-ML Wiki | 15 → 9.6 KB | 239 → 21 KB | 259 → 41 KB | 214 → 1.3 KB |
| Lenticulum.jl | 16 → 6.8 KB | 239 → 17 KB | 289 → 66 KB | 214 → 1.3 KB |
| LenticulumLM | 15 → 4.5 KB | 238 → 13 KB | 241 → 18 KB | 214 → 1.3 KB |
| Moonkale | 13 → 3.7 KB | 236 → 11 KB | 294 → 69 KB | 214 → 1.3 KB |
| Sophia | 13 → 3.3 KB | 236 → 11 KB | 273 → 49 KB | 214 → 1.3 KB |
| mathstruct.org | 12 → 11 KB | 42 → 20 KB | 258 → 60 KB | 4.6 → 1.3 KB |

mathstruct.org's medians are mostly its landing pages, which neither engine builds.

A first visit in Chromium, from this server only (Quartz's fonts and KaTeX come from other hosts,
which the container does not reach, and are not in its numbers):

| page | Quartz | engine |
|---|---|---|
| Sophia, Start Here | 806 KB, of it 568 the content index | 193 KB, of it 181 fonts |
| CT-ML Wiki, Yoneda Lemma (formulas) | 922 KB, of it 679 the content index | 332 KB, of it 306 fonts |
| Moonkale, Status | 1,701 KB, of it 1,331 the content index and 114 an image | 324 KB, of it 181 fonts and 114 an image |

The stylesheet of every page is 6 KB, and code, callouts, tabs, diagrams, formulas and listings
have one each, loaded where they occur. The explorer's tree, fetched when a folder is opened, is
0.3 KB (mathstruct.org) to 12.3 KB (Moonkale).

## The comparison

`tools/parity.ts compare`: no URL and no file missing, no link newly broken on any site, now with
the links of the shell; what else it finds is as before ([[Feeds and Search 2026-12-21]]), but for
the order of a few folder pages (below) and the 404 page, which has its heading once.

The shell on all 2,347 pages that Quartz's layout has built. The same everywhere: language switch,
bylines, tags, backlinks (as sets), footer links, the comment threads' ids (the 404 page has no
thread here). Different:

| part | pages | why |
|---|---|---|
| breadcrumbs | 503 | Quartz replaces every hyphen by a space, also in titles: "S ADR 0001". A title is now as it is written; only a folder's name loses them. On 7 of the pages also the links, wrong in Quartz ([[QP-002 Folder pages beside a same-named note break their links]]) |
| reading time | 175 | one minute more on 158, two to five on 17: Quartz's text runs the cells of a table and other blocks together and so counts fewer words (one page per site looked at) |
| listings | 18 | 8 folder pages by dates only: a folder without a note of its own has the date of the newest note in it, where Quartz dates one that has only folders by the build. 3 tag indexes: ties in the first ten. 7 pages: links fixed (QP-002) |
| contents | 2 | quote marks ([[Markdown Pipeline 2026-12-17]]) |

By eye: four pages at 1400 and 390 pixels in light, four others at 1400 in dark. The same but for
spacing. Of twenty elements measured on the first four, those of the text have the same sizes,
weights and colours; at 1400 pixels they start within 3 pixels of Quartz's (above any formula), at
390 the text of a page starts between 27 pixels higher and 7 lower, because the bar with the menu
is laid out anew. Left out on purpose: the rule above an empty comment section.

In Chromium: folders open, stay open on the next page and are in the page without scripts; the
panels fold; the menu opens and closes on a phone; giscus is asked for only near the end of the
page (tried on one long page).

## Not measured

- A comment thread itself, and diagrams in TikZ's own fonts: their hosts are not reachable here.
- Most pages by eye; dark on a phone.
- Firefox and Safari; the fade at the end of a long list needs scroll-driven animation, without
  which there is none.
- Screen readers.
- Quartz's bytes from other hosts.
