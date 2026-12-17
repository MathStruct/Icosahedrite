#design

> **Status: draft (2026-12-17, Claude).** Related: [[Q-ADR-0001 One shared engine for every site]], [[Q-ADR-0003 Rebuild the engine on Astro]], [[Backlog A Astro Rebuild]]. Code: `mathstruct/site.sh`, `mathstruct/config.ts`, `mathstruct/layout.ts`.

> Sources: code at commit 4e13764; `MATHSTRUCT.md`; surveyed 2026-12-17: the Lenticulum.jl vault (`vault/`, 288 notes) and mathstruct.org (`content/`, 24 notes) by `grep -rlE` counts; measured: [[QP-001 Every page downloads every feature]].

## Scope

What the six sites rely on from the engine today, written down so that a rebuilt engine can be
checked against it (the parity harness, A2) and a change to it is a visible decision. It
describes the Quartz engine as it is; where the rebuild may differ on purpose, it says so.
Not yet surveyed: the vaults of the CT-ML Wiki, LenticulumLM, Sophia and Moonkale (A1).

## The contract

### §1 The build entry point

1. A site calls `mathstruct/site.sh SITE_DIR CONTENT_DIR [OUT_DIR] [--serve]` through its own
   `site/build.sh`, which fetches this repository at `QUARTZ_REF` (default `main`), or uses
   `QUARTZ_DIR` as it is.
2. `SITE_DIR` holds the site's configuration, `.tikz-cache/` (committed, keyed by content hash;
   created if missing) and optionally `static/`, whose files replace the engine's static files
   (e.g. `icon.png`).
3. `OUT_DIR` (default `SITE_DIR/public`) receives a complete static site for GitHub Pages.
4. `--serve` serves on `http://localhost:8080` and rebuilds when a note changes.
5. The build reports pages whose math failed to render (today: KaTeX's `katex-error`).
6. The checkout of the engine is left clean after a build.

### §2 Site options

The site's configuration sets (`mathstruct/config.ts` `SiteOptions`, `mathstruct/layout.ts`
`LayoutOptions`; their doc comments are authoritative):

- **site:** `pageTitle`, `pageTitleSuffix`, `baseUrl` (no protocol; may have a path,
  e.g. `mathstruct.org/Sophia`), `locale`, `ignorePatterns` (added to `private`, `.obsidian`,
  `.tikz-cache`), `defaultDateType`, `dateSources` (frontmatter, git, filesystem), `math` (engine
  or chain of `typst`, `katex`, `mathjax`), `rss`, `cname`, `peoplePages`;
- **layout:** `footerLinks`, `comments` (giscus ids), `commentsEnabled`, `icon`, `wordmark`,
  `wordmarkStyle` (`integral`, `clef`), `wordmarkHref`, `explorer` options, `right` (extra
  components), `searchSites` (other sites the search looks through; default all MathStruct sites).

The rebuild may rename these options; it must offer each of them or record in an ADR why not.

### §3 Markdown syntax in use

Notes are markdown with YAML frontmatter. Files counted per vault (Lenticulum.jl / mathstruct.org):

| syntax | Lenticulum.jl | mathstruct.org | today |
|---|---|---|---|
| wikilinks `[[Note]]`, `[[Note\|label]]`, `[[Note#Heading]]`, labels with math or code | 285 | 21 | resolved by note name ("shortest"), across the whole vault |
| embeds `![[…]]` | 0 | 1 | Obsidian embeds (images, notes) |
| callouts `> [!type]` (foldable with `+`/`-`) | 45 | 4 | |
| inline tags `#tag` (the tag line) | 288 | 2 | tag pages |
| display math `$$…$$` (fences on their own lines), inline `$…$` | 85 | 4 | KaTeX by default; `math:` in frontmatter pins `typst` or `latex` |
| ` ```typst ` fences, `math: typst` | 0 | 3 | Typst |
| ` ```tikz ` fences (TikZJax format) | 12 | 3 | SVG at build time, cached, dark-mode variant |
| ` ```tabs ` fences | 6 | 1 | tabs |
| ` ```mermaid ` fences | 2 | 0 | rendered in the browser |
| block ids `^id` | 5 | 1 | link targets |
| highlights `==…==` | 5 | 0 | `<mark>` |
| comments `%%…%%` | 0 | 5 | removed from the output |
| footnotes `[^1]` | 1 | 0 | GFM footnotes |
| GFM tables, task lists, strikethrough; code with syntax highlighting | yes | yes | |

Frontmatter keys the engine reads: `title`, `description`, `tags`, `aliases` (redirect pages),
`created`/`modified`/`date`, `authors` (or `author`), `math` (or `mathEngine`), `lang`,
`comments: false`, `draft: true`. mathstruct.org uses `title`, `description`, `tags`, `math`,
`created`, `authors`; the Lenticulum.jl vault uses no frontmatter.

Under [[Q-ADR-0002 Static, small and not bound to Obsidian]], syntax not in this table (Roam,
ox-hugo, Obsidian features no vault uses) need not be supported.

### §4 URLs

1. A note `a/b/Note Name.md` is served at `<baseUrl>/a/b/Note-Name` (spaces become `-`, `&`
   becomes `-and-`, `%` becomes `-percent`, `?` and `#` are dropped; case is kept;
   `quartz/util/path.ts`). `index.md` is the folder's page.
2. A translation `Note.zh.md` is served at `Note-zh`; it is reachable only from its original's
   language switch and left out of search, graph, explorer, listings, backlinks, recent notes,
   sitemap and RSS (`MATHSTRUCT.md`, Translations).
3. Folder pages at each folder's path, tag pages at `tags/<tag>`, an alias redirect page per
   `aliases:` entry, `404.html`.
4. Every URL a site serves today keeps working after the rebuild, as the page or as a redirect.
   This is what the parity harness checks first.

### §5 Emitted files besides pages

`sitemap.xml`; `index.xml` (RSS, unless `rss: false`); `CNAME` (if `cname`); `favicon.ico`;
`static/` (the engine's and the site's); the vault's attachments (images, PDFs) at their paths;
`static/contentIndex.json` (used by search, graph, popovers and other sites' search).

### §6 Client features and the size budget

Features a reader has today: light/dark mode (remembered), reader mode, full-text search across
this site and `searchSites`, link previews on hover, local and global graph, file explorer, table of
contents with the current heading marked, backlinks, recent notes, callout folding, copy buttons
on code, copyable math, Mermaid diagrams, giscus comments, navigation without full reloads.

The budget (proposed; the baseline is [[QP-001 Every page downloads every feature]]):

1. a page loads only the scripts and styles of the features on it;
2. a text note with no math, diagram or comments loads at most 30 KB of gzipped JavaScript
   before interaction (today: about 218 KB plus a 50 KB index on Quartz's docs);
3. KaTeX and TikZ styles and fonts load only on pages with math or diagrams;
4. search, graph and Mermaid load their code and data when first used;
5. the parity harness reports the bytes per page for both engines, and CI fails a change that
   raises them above the budget.

## Checked by

Nothing yet: the parity harness (A2) and the budget check (A10) will check §1–§6.

## Open

- §2: whether the rebuild keeps `siteConfig`/`siteLayout` as they are or a site's configuration
  is rewritten once at the switch ([[Q-ADR-0003 Rebuild the engine on Astro]]).
- §3: the four vaults not yet surveyed (A1).
- §6: the budget's numbers are proposals until measured on the sites (A2) and accepted.
