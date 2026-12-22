#measurement

> The six MathStruct sites built with the new engine's markdown pipeline (A4) and compared page by
> page with their Quartz builds: every page's content links to the same pages, its text is the
> same but for quote marks the engine now closes correctly, and its elements are the same but for
> seven notes with a loose list. What still differs is explained by A5 and A6.

> Sources: measured 2026-12-17 in a Linux container (Node 22): the Quartz builds rebuilt from `main` (4e13764) with `BROWSER_PAGES=0 tools/baseline.sh <worktree of main> <q> <the six site repositories>`, the engine's with `ICOSAHEDRITE=1 BROWSER_PAGES=0 tools/baseline.sh <this checkout> <e> …`, then `tools/parity.ts compare <q>/<site>.weight.json <e>/<site>.weight.json` per site; the sites at the commits of [[Baseline 2026-12-17]] (CT-ML Wiki e964b70, LenticulumLM 3fd82df, Moonkale 6b754a0, Sophia 02933ed, Lenticulum.jl 835195f, mathstruct.org b69cb16). A raw comparison of each page's `<article>` HTML was made with a throwaway script (not in the repository). code: `engine/src/lib/markdown.ts`, `engine/src/lib/transformers/`, `tools/parity.ts`.

## How to read it

`tools/parity.ts compare` now compares, besides URLs and links ([[Engine Skeleton 2026-12-17]]),
each page's article as text with all whitespace removed (*text differs*; Quartz drops the
whitespace between table cells, so whitespace is no difference) and its elements counted by tag,
`tag.class` and `#id` (*elements differ*).

## The comparison

| site | content links differ | text differs | elements differ | newly broken links | build (Quartz / engine) |
|---|---|---|---|---|---|
| mathstruct.org | 0 | 0 | 4: folder pages (A5) | 33: attachments (A6) | 9 s / 7 s |
| CT-ML Wiki | 0 | 40: quotes | 0 | 1,319: tag pages (A5) | 34 s / 22 s |
| Lenticulum.jl | 0 | 40: quotes | 0 | 499: tag pages | 24 s / 25 s |
| LenticulumLM | 0 | 0 | 0 | 15: tag pages | 4 s / 3 s |
| Sophia | 0 | 18: quotes | 7: loose lists | 517: tag pages | 12 s / 10 s |
| Moonkale | 0 | 33: quotes | 7: loose lists | 514: tag pages | 18 s / 17 s |

The build times include each site's own steps; the engine's still writes no list pages and no
layout (A5, A7). The URLs missing are those of [[Engine Skeleton 2026-12-17]]: folder and tag pages
and `404` (A5).

The differences, each checked:

- **Quotes** (131 pages, 197 characters): smart quotes after a `?`, `!` or `)` inside quotes.
  Quartz writes `right?‘”` and `“C++“`, the engine `right?’”` and `“C++”`: its
  `retext-smartypants` is 6.2.0, Quartz's 6.1.0. The engine's are the right ones. No other text
  differs once quote marks are set aside.
- **Loose lists** (seven of Sophia's notes, also published by Moonkale): a list item holding a
  blank line (`canon.md`: a nested list, a blank line, a paragraph) makes the list loose in
  CommonMark, so its items are paragraphs. The engine's `mdast-util-from-markdown` 2.1.0 does so;
  Quartz's 2.0.0 renders the list tight.
- **Folder pages** (mathstruct.org, 4): Quartz's folder page is written by its folder emitter,
  whose article lacks the `popover-hint` class; the engine renders the folder's `index.md` as a
  note until A5.

The raw HTML of every article, compared with hrefs set aside and serialisation normalised (`&lt;`
and `&#x3C;`, a `style`'s last `;`, `attr` and `attr=""`; the article's own attributes left out), differs on 25 pages:
the 14 with loose lists, ten Mermaid diagrams (Moonkale 9, Lenticulum.jl 1) whose source in `data-clipboard` keeps `<`
unescaped, which HTML allows in an attribute, and one page of mathstruct.org
(`guides/authoring`) where a code fence left open by a nested ` ```` ` fence in the note starts
with a newline in Quartz's build and without it in the engine's (`micromark` 4.0.0 against
4.0.3).

The pages' descriptions (`<meta name="description">`) are the same on 1,876 of 1,884 pages; the
eight others differ in the whitespace between table cells and in quotes, as above.

## What the pipeline covers

All the syntax of [[Q-SPEC-001 What a Site Relies On]] §3: wikilinks with labels, headings,
block ids and math or code in labels; math with the site's chain of engines (Typst and KaTeX on
three sites) and `math:` in a page's frontmatter, parsed before wikilinks (CT-ML Wiki's
`$[[p,q,q]]$` and `$[F, G](a)$` are math again); inline tags; tables; ` ```tabs `; ` ```tikz `
from the sites' caches (no diagram was rendered anew: the sites' `.tikz-cache/` stayed
unchanged); ` ```mermaid `; callouts; syntax highlighting; markdown links and images; block ids;
` ```typst `; embeds of notes, sections and blocks; comments; task lists. Also heading ids and
anchors, the title heading dropped, the table of contents, the description, dates (frontmatter,
git, filesystem), translations (a translation's links go to translations: mathstruct.org's
`people/index-zh` links as in Quartz), and the features a page uses, so that its stylesheets and
scripts can be loaded only there.

**Size.** KaTeX's stylesheet is linked only from pages with KaTeX output (422 of 474 on CT-ML
Wiki, 293 of 385 on Lenticulum.jl, 2 of 603 on Moonkale, 2 of 360 on Sophia, 13 of 16 on
LenticulumLM, 3 of 46 on mathstruct.org), TikZ's font stylesheet only from pages with a diagram;
Quartz links both from every page. HTML per page (gzip, median) 2.2–4.9 KB on the five sites
without landing pages.

## Not measured

- The table of contents and the dates: computed and stored with each page, but shown by no page
  until A7; checked by `engine/test/markdown.test.ts` only.
- MathJax: no site uses it; tested on one formula.
- A TikZ diagram rendered by the engine rather than read from a cache.
- The browser loads (`BROWSER_PAGES=0`); the dev server.
- Anchors of links (`#heading`): compared without them.
