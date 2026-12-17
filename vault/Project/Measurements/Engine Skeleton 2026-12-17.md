#measurement

> The six MathStruct sites built with the new engine's skeleton (A3) and compared page by page
> with their Quartz builds of [[Baseline 2026-12-17]]: every note is at its URL, and every link in
> a note's content points where Quartz's points, except where a row still to do explains the
> difference.

> Sources: measured 2026-12-17 in a Linux container (Node 22): `ICOSAHEDRITE=1 BROWSER_PAGES=0 tools/baseline.sh <this checkout> <out> <the six site repositories>`, the Quartz builds of the baseline weighed again with `tools/parity.ts weigh` (for their content links), then `tools/parity.ts compare <quartz>.json <engine>.json` per site; the sites at the same commits as the baseline. code: `engine/`, `tools/parity.ts`, `tools/icosahedrite-site.sh`, `tools/site-json.ts`.

## How to read it

- **Pages:** HTML files; Quartz's count includes its folder pages, tag pages, alias redirects and
  `404.html`, which the skeleton does not write yet (A5). mathstruct.org's count includes the
  pages of its `landing/` (Astro, built by the site's script in both runs).
- **Missing URLs:** pages of Quartz's build that the engine's lacks, by kind.
- **Content links:** the internal links inside a page's `<article>`, resolved to the page they
  point to, compared as a multiset per page (`compare`'s *relinked*). Tag links (`#tag` in the
  text, A4) are counted apart: the first number counts every page that differs, the second the pages
  that still differ once tag links are set aside.
- **Newly broken:** links broken in the engine's build and not in Quartz's, identified by page
  and target (not by how the href is written), by what the target is.

## The comparison

| site | Quartz pages | engine pages | missing URLs | pages whose content links differ (all / without tags) | newly broken | broken in the engine's build |
|---|---|---|---|---|---|---|
| mathstruct.org | 55 | 46 | 9: 8 tag, 404 | 1 / 1: `people/index-zh` | 33: attachments | 33 |
| CT-ML Wiki | 489 | 474 | 15: 3 folder, 11 tag, 404 | 474 / 51 | 3: math read as links | 3 |
| Lenticulum.jl | 438 | 385 | 53: 30 folder, 22 tag, 404 | 382 / 0 | 0 | 5 |
| LenticulumLM | 28 | 16 | 12: 3 folder, 8 tag, 404 | 14 / 0 | 0 | 1 |
| Sophia | 472 | 360 | 112: 86 folder, 25 tag, 404 | 358 / 0 | 0 | 16 |
| Moonkale | 899 | 603 | 296: 99 folder, 196 tag, 404 | 356 / 0 | 0 | 56 |

No URL is missing that is not a folder page, a tag page or `404`, and no URL is added. Every
note page of Quartz's build has its page in the engine's.

The pages whose content links differ once tag links are set aside, and why:

- **CT-ML Wiki, 48 pages:** links inside ` ```tabs ` fences, which the skeleton shows as code
  (A4).
- **CT-ML Wiki, `List-Monad` and `Monoidal-Closed-Category`:** `$[[p,q,q]]$` and
  `$[F, G](a)$` inside math are read as a wikilink and a markdown link, because math is not parsed
  yet (A4). These are also the 3 newly broken links.
- **CT-ML Wiki, the front page:** Quartz's front page is a folder page that lists every note
  below the content (A5).
- **mathstruct.org, `people/index-zh`:** in a translation, Quartz points a link to the
  translation of its target when there is one (`Translations`, A4).

Broken links in the engine's builds, other than the newly broken: the links to notes that do
not exist, the same in both builds ([[QP-003 Links to missing notes are published silently]]: 5,
16, 56, 1 on Lenticulum.jl, Sophia, Moonkale, LenticulumLM). mathstruct.org's 33 are its
attachments (images, PDFs), not copied yet (A6).

Quartz's own documentation (`docs/`, 75 notes) built both ways: 9 URLs missing (8 tag pages,
`404`), 5 links newly broken (4 to tag pages, 1 to an image), 1 page whose content links differ
(a tag link).

## Other observations

- **Size.** No note page of the engine's builds loads a script or a stylesheet yet; HTML per
  page 1.7–3.3 KB (median), up to 57 KB, on the five sites without landing pages. Not comparable with the baseline until the layout (A7) and
  the client features (A8) exist.
- **Build time.** 3–12 s per site, the site's own steps included, against 6–28 s with Quartz;
  not comparable either: no math, TikZ, syntax highlighting or list pages yet.
- **Folder pages beside a same-named note** ([[QP-002 Folder pages beside a same-named note break their links]]):
  Quartz's builds have 36, 24 and 27 broken links on such pages (Lenticulum.jl, Sophia, Moonkale) that
  the engine's builds do not have, but only because the engine writes no folder pages yet. The
  fix is in place for the pages it writes: links are root-relative, and the harness checks each
  folder page from both of its URLs. A5 has to keep it so.
- The slug shared by two files is reported by the build; no site has one.

## Not measured

- The sites' browser loads (`BROWSER_PAGES=0`): no page has a script to fetch anything.
- Anchors (`#heading`) of links: compared without them; headings get their ids with A4.
- `--serve` (the dev server): the folder-page stand-in route (`engine/src/lib/route.ts`) is
  renamed only by the build, so `astro dev` serves a folder's page at `a/_index`.
