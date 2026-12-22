#measurement

> The six MathStruct sites built with the new engine after A5 (folder pages, tag pages, alias
> redirects, 404) and compared page by page with their Quartz builds: no URL that Quartz serves is
> missing on any site, no link is newly broken but mathstruct.org's RSS feed (A6), and the 87 links
> of [[QP-002 Folder pages beside a same-named note break their links]] work.

> Sources: measured 2026-12-18 on Daniel's machine (Node 26): the Quartz builds from `main`
> (4e13764) with `BROWSER_PAGES=0 tools/baseline.sh <worktree of main> <q> <the six site
> repositories>`, the engine's with `ICOSAHEDRITE=1 BROWSER_PAGES=0 tools/baseline.sh <this
> checkout> <e> …`, then `tools/parity.ts compare <q>/<site>.weight.json <e>/<site>.weight.json`
> per site, and a throwaway script (not in the repository) sorting the pages whose elements differ
> into folder, tag and note pages through `compare()`; the sites as clones at mathstruct.org
> 8f53e9e, CT-ML Wiki e964b70, Lenticulum.jl 835195f, LenticulumLM 3fd82df, Sophia 02933ed,
> Moonkale 6b754a0. code: `engine/src/lib/listing.ts`, `engine/src/pages/[...slug].astro`,
> `engine/src/pages/404.astro`, `engine/src/layouts/Listing.astro`.

## The comparison

| site | URLs missing | newly broken links | links fixed | content links elsewhere | elements differ |
|---|---|---|---|---|---|
| mathstruct.org | 0 | 33: `/index.xml` (A6) | 0 | 0 | 12: listing pages |
| CT-ML Wiki | 0 | 0 | 0 | 0 | 14: listing pages |
| Lenticulum.jl | 0 | 0 | 36 (QP-002) | 1 (QP-002) | 52: listing pages |
| LenticulumLM | 0 | 0 | 0 | 0 | 11: listing pages |
| Sophia | 0 | 0 | 24 (QP-002) | 3 (QP-002) | 118: 111 listing pages, 7 loose lists |
| Moonkale | 0 | 0 | 27 (QP-002) | 3 (QP-002) | 302: 295 listing pages, 7 loose lists |

No site has URLs only in the new build, and no title differs. Text differs as in
[[Markdown Pipeline 2026-12-17]] (quote marks, where the engine is right).

## What the differences are

- **Links fixed, content links elsewhere:** the seven folder pages beside a same-named note of
  QP-002. Quartz resolves their links from the wrong directory (`crates/crates/…`,
  `Gaussian-Graphs/Gaussian-Graphs/…`); the engine writes them root-relative, so they work from
  `X` and `X/`. 36 + 27 + 24 = 87, the count of QP-002.
- **Elements, listing pages:** on folder and tag pages the engine's listing page has an
  `<article class="popover-hint">` where Quartz's first article has none or a different shape, and
  the tag index has one `<p>` fewer. The listing's markup is A7's (layout); the links in it are the
  same as Quartz's.
- **Elements, notes:** the loose lists of [[Markdown Pipeline 2026-12-17]].

## Not measured

Browser loads (`BROWSER_PAGES=0`); the listing pages' order against Quartz's (the harness compares
link sets, not order); GitHub Pages' answer for an alias `X.html` beside a folder `X/index.html`
(Quartz writes the same pair).
