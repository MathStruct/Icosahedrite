#design

> **Status: draft (2026-12-17, Claude; §3 and §6 from the baseline of the six sites).** Related: [[Q-ADR-0001 One shared engine for every site]], [[Q-ADR-0003 Rebuild the engine on Astro]], [[Backlog A Astro Rebuild]]. Code: `mathstruct/site.sh`, `engine/src/lib/site.ts`.

> Sources: code at commit 4e13764; `MATHSTRUCT.md`; measured 2026-12-17: [[Baseline 2026-12-17]] (`tools/baseline.sh` over the six sites), [[QP-001 Every page downloads every feature]].

## Scope

What the six sites rely on from the engine today, written down so that a rebuilt engine can be
checked against it (the parity harness, A2) and a change to it is a visible decision. It was written
from the Quartz engine that built the sites until December 2026 ("today" in §3 and §4 is
2026-12-17); Quartz is retired since (A13).

## The contract

### §1 The build entry point

1. A site calls `mathstruct/site.sh SITE_DIR CONTENT_DIR [OUT_DIR] [--serve]` through its own
   `site/build.sh`, which fetches this repository at `ICOSAHEDRITE_REF` (default `main`),
   or uses `ICOSAHEDRITE_DIR` as it is. A site may hold the engine at a commit, so the history of
   `main` is never rewritten.
2. `SITE_DIR` holds the site's configuration (`site.config.ts`,
   [[Q-ADR-0007 One configuration file per site]]), `.tikz-cache/` (committed, keyed by content hash;
   created if missing), `.example-cache/` with the option `examples` (committed too,
   [[Q-ADR-0019 Examples run at build time and their results are committed]]), and optionally `static/`, whose files replace the engine's static files
   (e.g. `icon.png`).
3. `OUT_DIR` (default `SITE_DIR/public`) receives a complete static site for GitHub Pages.
4. `--serve` serves on `http://localhost:8080` (below it at the site's path,
   `/Sophia/`) and shows a note again when it changes. `SITE_BASEURL` replaces `baseUrl`.
5. The build reports pages whose math failed to render (KaTeX's `katex-error`).
6. The checkout of the engine is left clean after a build.

### §2 Site options

The site's configuration, `site.config.ts`, sets (the doc comments of `Options` in
`engine/src/lib/site.ts` are authoritative; a build with an unknown or wrong option stops and names
it):

- **site:** `vault` (the notes' folder, default `notes`; the build scripts of the MathStruct sites name it instead), `pageTitle`, `pageTitleSuffix`, `baseUrl` (no protocol; may have a path,
  e.g. `mathstruct.org/Sophia`), `locale`, `ignorePatterns` (added to `private`, `.obsidian`,
  `.tikz-cache`, `.example-cache`), `defaultDateType`, `dateSources` (frontmatter, git, filesystem), `math` (engine
  or chain of `typst`, `katex`, `mathjax`), `rss`, `cname`, `feeds`, `peoplePages`,
  `addedPaths` (what the site's own script adds after the build, so that links there count as working),
  `removedPaths` (published URLs that are to go);
- **shared options:** `extends`, files whose options the site's own go over, with a `static/` beside each. `site.sh` puts
  `mathstruct/preset.ts` under every site: `peoplePages`, `searchSites` (all MathStruct sites), the wordmark, the icon
  and the picture of a shared page. The engine's own defaults name no organisation ([[Q-ADR-0020 One engine for everyone with a MathStruct preset]]);
- **layout:** `footerLinks`, `comments` (giscus ids), `commentsEnabled`, `icon`, `wordmark` (a name of
  `wordmarks`, in the preset `integral` or `clef`; `false` for none), `folderOrder` (of the explorer),
  `recentNotes`, `searchSites` (other sites the search looks through), `panes` (other pages beside the one that is read,
  [[Q-ADR-0025 Pages beside the page]]);
- **look:** `colors` (`background`, `strong`, `text`, `quiet`, `faint`, `lines`, `accent`, `highlight`, `marker`; each one
  hex colour or a pair for light and dark), `fonts` (`body`, `headings`, `title`, `code`) and `stylesheet`, a file that
  every page loads after the engine's. TikZ diagrams and the pictures for shared links take the colours too, not the fonts.
  There are no components of a site's own ([[Q-ADR-0005 The page shell without scripts]]).

### §3 Markdown syntax in use

Notes are markdown with optional YAML frontmatter. The full counts per site are in
[[Baseline 2026-12-17]]; in short (files that use it, of 1,505 notes on the six sites):

| syntax | used by | today |
|---|---|---|
| wikilinks `[[Note]]`, `[[Note\|label]]`, `[[Note#Heading]]`, labels with math or code | all six (1,460 notes, 18,759 links) | resolved by note name ("shortest"), across the whole vault |
| inline math `$…$`, display math `$$…$$` (fences on their own lines) | five (25,566 inline formulas) | KaTeX by default; `math:` in frontmatter pins `typst` or `latex`; a chain per site |
| inline tags `#tag` (the tag line) | four (1,229 notes) | tag pages |
| tables | all six | GFM |
| ` ```tabs ` fences | CT-ML Wiki (321 notes), Lenticulum.jl | tabs |
| ` ```tikz ` fences (TikZJax format) | four (72 notes) | SVG at build time, cached, dark-mode variant |
| ` ```mermaid ` fences | Moonkale (26 notes), Lenticulum.jl | rendered in the browser; by the new engine at build time |
| callouts `> [!type]` (note, important, warning, success, tip, info, quote) | four (113 notes) | |
| theorems `> [!theorem] Name` and the like, with an id, and links to them ([[Q-ADR-0009 Theorems are callouts with an id]]) | none | since 2026-12-22 |
| proofs, hints, solutions `> [!proof]` and exercises `> [!exercise]` ([[Q-ADR-0010 Proofs, hints and solutions fold]]) | none | since 2026-12-23 |
| code with syntax highlighting (sh, haskell, julia, rust, toml, sql, cypher, datalog, …) | all six | |
| markdown links to notes `[a](b)`, images `![](…)` | five | |
| block ids `^id` | LenticulumLM, Lenticulum.jl (292 uses) | link targets |
| ` ```typst ` fences | mathstruct.org | Typst |
| `macros.tex`, `macros.typ` in the vault's root; `notation: true` or `all` in frontmatter | none yet | [[Q-ADR-0014 Macros are a file of the vault]]: macros for every note, symbols that lead to their definitions, a list of them |
| `[@key]`, `@key` for a work of the site's bibliography (option `bibliography`, `bibliography.bib` in the vault); `bibliography: all` in frontmatter | none yet | [[Q-ADR-0015 Citations as Pandoc writes them]] |
| embeds `![[…]]` | Moonkale, CT-ML Wiki (6 uses) | Obsidian embeds |
| comments `%%…%%` | mathstruct.org (5 uses) | removed from the output |
| task lists | Moonkale (16 uses) | GFM |
| flashcards `> [!flashcard]`, with a title or with gaps `==…==`, `\cloze{…}` ([[Q-ADR-0013 Flashcards are callouts and decks are lists]]) | none | since 2026-12-23 |
| footnotes, highlights `==…==`, foldable callouts | none | (supported today, unused); a highlight begins and ends without a space and may hold formulas, links and `=` since 2026-12-23 |

Frontmatter keys the engine reads: `title`, `description`, `tags`, `aliases` (redirect pages),
`created`/`modified`/`date`, `authors` (or `author`), `math` (or `mathEngine`), `lang`,
`comments: false`, `draft: true`. In use: mathstruct.org `title`, `description`, `tags`, `math`,
`created`, `authors`; Moonkale `title`, `tags`, `description`, `status`, `phase`, `date`; the
other four almost none (their notes open with a tag line).

Under [[Q-ADR-0002 Static, small and not bound to Obsidian]], syntax not in this table (Roam,
ox-hugo, Obsidian features no vault uses) need not be supported.

### §4 URLs

1. A note `a/b/Note Name.md` is served at `<baseUrl>/a/b/Note-Name` (spaces become `-`, `&`
   becomes `-and-`, `%` becomes `-percent`, `?` and `#` are dropped; case is kept;
   `engine/src/lib/path.ts`). `index.md` is the folder's page.
2. A translation `Note.zh.md` (`de`, `en`, `zh`) is served at `Note-zh`; it is reachable only from its original's
   language switch and left out of search, graph, explorer, listings, backlinks, recent notes,
   sitemap and RSS (`MATHSTRUCT.md`, Translations).
3. Folder pages at each folder's path, tag pages at `tags/<tag>`, an alias redirect page per
   `aliases:` entry, `404.html`.
4. Every URL a site serves today keeps working after the rebuild, as the page or as a redirect.
   This is what the parity harness checks first. A redirect keeps the link's `#…` (without scripts it
   arrives at the top of the page).
5. A folder page `a/index.html` is served at both `a/` and `a` (GitHub Pages answers both without
   a redirect), and sites link to both. A page's links work from every URL it is served at; the
   rebuild writes internal links root-relative with the base path (`/Sophia/a/b`), which meets this
   by construction. Today's engine does not ([[QP-002 Folder pages beside a same-named note break their links]]).
6. A link whose target is not published is shown as marked text (`span.broken-link`), not as a link, and
   the build lists it (A15).
   A link to a place that its page does not have (`Note#heading`) stays a link and is listed too.
7. A build in CI stops if a URL that the live site has would be gone without a redirect, unless
   `removedPaths` names it (C13). Pages of the code's symbols and files (`code/`, `source/`, option `code`) may go: a build
   only reports them (Q-ADR-0021).

### §5 Emitted files besides pages

`sitemap.xml`; `index.xml` (RSS, unless `rss: false`) and one per folder or tag in `feeds`; `CNAME` (if `cname`); `favicon.ico`;
`.nojekyll` (without it GitHub Pages leaves out files named `_…` when a site is published from a branch);
`static/` (the engine's and the site's); the vault's attachments (images, PDFs) at their paths;
`pagefind/` (the search index, which the other sites' search reads too); `static/graph.json` and
`static/explorer.json`; `static/urls.json`, which the next build reads (C13);
`static/items.json`, `static/items/` and `static/decks.json` on a site with flashcards or other items ([[Q-SPEC-003 Items, Decks and Events]]). A vault's `decks/*.yaml` are not published. Quartz's `static/contentIndex.json` is no longer written (A13).

### §6 Client features and the size budget

Features a reader has today: light/dark mode (remembered), columns that fold (remembered; the reader mode until C33), full-text search across
this site and `searchSites`, link previews on hover, local and global graph, file explorer, table of
contents with the current heading marked, backlinks, recent notes, callout folding, copy buttons
on code, Mermaid diagrams, giscus comments, navigation without full reloads. Formulas
cannot be copied as LaTeX, though Quartz loads a script for it ([[Client Features 2026-12-22]]). The
new engine has all of these but the last, for which it prefetches
([[Q-ADR-0006 Client features without a router]]).

The budget (accepted 2026-12-22; the baseline is [[QP-001 Every page downloads every feature]]):

1. a page loads only the scripts and styles of the features on it;
2. a page of the new engine loads at most 10 KB of gzipped JavaScript and data before interaction,
   with whatever features it has (Daniel, 2026-12-22; Quartz: 214 KB of script plus the content
   index, 27 KB to 1.3 MB, on every page of its five sites, [[Baseline 2026-12-17]]). A page the
   engine does not build (mathstruct.org's `landing/`) may load 30 KB;
3. KaTeX and TikZ styles and fonts load only on pages with math or diagrams;
4. search and graph load their code and data when first used, and diagrams are drawn by the build;
5. the parity harness reports the bytes per page for both engines, and CI fails a change that
   raises them above the budget (`tools/budget.sh`, on this repository's site and the CT-ML Wiki). Files of other hosts, images, fonts and the size of the HTML and the stylesheets
   have no limit.

## Checked by

`tools/parity.ts` (A2): §3 (each page's article text and elements, two builds compared), §4 (URLs
missing or added between two builds, broken links from every URL a page is served at, the pages
each page's content links to, listings, where redirects lead), §5 (files missing) and §6 (bytes per page, static and
in the browser); `tools/survey.ts` (A1): §3; `tools/baseline.sh` runs both over the sites.
`engine/test/path.test.ts`: §4.1, §4.2 and link resolution, against what Quartz's functions
answered (recorded in `engine/test/quartzPaths.json`). `tools/budget.ts`
(A10): §6, in CI.

## Open

- Nothing of §6: the budget is accepted (Daniel, 2026-12-22). The new engine's pages have at most
  4.8 KB on the six sites, mathstruct.org's landing pages 13.8 KB, scripts written into the page
  counted uncompressed.
