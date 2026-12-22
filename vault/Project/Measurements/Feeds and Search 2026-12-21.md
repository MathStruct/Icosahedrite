#measurement

> The six MathStruct sites built with the new engine after A6 (attachments, feeds, `static/`,
> search index) and compared with their Quartz builds: no URL, no file and no link is missing on
> any site, every note's entry in the content index is the same, and a first search downloads
> 129–164 KB where Quartz's downloads the whole index with every page.

> Sources: measured 2026-12-21 in a Linux container (Node 22): the Quartz builds from `main` (4e13764) with `BROWSER_PAGES=0 tools/baseline.sh <worktree of main> <q> <the six site repositories>`, the engine's with `ICOSAHEDRITE=1` (one copy of the engine per parallel build), then `tools/parity.ts weigh` and `compare` per site; the sites at the commits of [[Baseline 2026-12-17]]. File contents, feeds and listing dates compared and searches run in Chromium with throwaway scripts (not in the repository). code: `engine/src/lib/feeds.ts`, `engine/src/lib/files.ts`, `engine/src/integration.ts`, `tools/parity.ts`.

## The comparison

`tools/parity.ts compare` now also compares the files that are not pages (*files missing*; Quartz's
own `index.css`, `prescript.js` and `postscript.js` left out), the entries and order of listings,
and where redirects lead.

| site | notes | URLs / files missing | newly broken links | attachments | listings in another order |
|---|---|---|---|---|---|
| mathstruct.org | 19 | 0 / 0 | 0 (33 before A6) | 0 | 0 |
| CT-ML Wiki | 474 | 0 / 0 | 0 | 0 | 9 |
| Lenticulum.jl | 385 | 0 / 0 | 0 | 0 | 14 |
| LenticulumLM | 16 | 0 / 0 | 0 | 0 | 0 |
| Sophia | 360 | 0 / 0 | 0 | 54 | 18 |
| Moonkale | 603 | 0 / 0 | 0 | 47 | 32 |

- **Attachments and `static/`:** byte for byte the same. `favicon.ico` differs in bytes: the same
  icon scaled by another version of `sharp` (0.35).
- **`static/contentIndex.json`:** the same 1,857 notes with the same title, path, tags, text
  (whitespace and quote marks aside, [[Markdown Pipeline 2026-12-17]]) and links to notes. Links to
  anything but a note (tag pages, images) are left out: Quartz's graph skips them.
- **`sitemap.xml`:** the same URLs. **`index.xml`:** the same ten notes with the same dates on the
  four sites that have a feed.
- **Listing order** (not measured on 2026-12-18): entries change places only where their dates are
  equal (checked on all 72 folder and tag pages that differ in
  order; the tag index, which shows ten notes per tag, was compared by its entries only, and shows
  others on three sites). The content and element differences are those of [[List Pages 2026-12-18]].

## Search

The index is Pagefind's, split into chunks. One search in Chromium, from a page without scripts:
the code, the chunks needed and the first eight results, gzipped (Pagefind's own files are
compressed already), against Quartz's `contentIndex.json`, which every page fetches:

| site | search | results | downloaded | `contentIndex.json` |
|---|---|---|---|---|
| Moonkale | extension | 163 | 149 KB | 1,329 KB |
| CT-ML Wiki | natural transformation | 84 | 164 KB | 676 KB |
| CT-ML Wiki | otimes | 84 | 129 KB | 676 KB |
| Lenticulum.jl | belief | 250 | 142 KB | 1,300 KB |

On the two small sites Quartz's index is smaller than such a search (LenticulumLM 27 KB,
mathstruct.org 19 KB), but it is fetched by every page, and Pagefind's files only by a search.

The results' URLs, which Pagefind makes from the address of `pagefind.js`, answered 200. A search
for a tag alone (the filter `tag`) works. Sophia's search with the other five sites' indexes merged
(`mergeIndex`) found pages on them with their right URLs; merging and showing 40 results downloaded
875 KB, where Quartz's search fetches all six content indexes, 3.8 MB.

## Not measured

- Search from a page's own interface: there is none before A8. The ranking was not compared with
  Quartz's.
- `astro dev`: it serves the feeds, not attachments, `static/`, or the search index (A9).
- The live GitHub Pages; the browser loads of the sites (`BROWSER_PAGES=0`).
