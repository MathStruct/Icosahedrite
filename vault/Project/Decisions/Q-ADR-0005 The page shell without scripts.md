#design

> **Status: proposed (2026-12-21, Claude; built that way with A7).** Related: [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-ADR-0003 Rebuild the engine on Astro]], [[QP-001 Every page downloads every feature]].

> Sources: [[Page Shell 2026-12-21]]; `quartz/components/Explorer.tsx` and its script; `engine/src/layouts/Page.astro`, `engine/src/components/`.

## Context

Quartz builds its explorer in the browser from `static/contentIndex.json`, the text of the whole
site: 27 KB to 1.3 MB on every page. Its folding, its menu on phones and its colours by the
system's theme are scripts too, and its fonts and KaTeX's stylesheet come from other hosts. A7 had
to choose anew for each.

## Options

**The explorer.**

1. The whole tree in every page: works without scripts; up to 12.3 KB gzipped more per page
   (Moonkale).
2. The tree as a file each page fetches: small pages, but no explorer without scripts, and a list
   that appears late.
3. The page has the list open down to itself; the other folders are closed and their content is
   fetched (`static/explorer.json`, 0.3–12.3 KB gzipped) when one is opened.

**Folding, the phone's menu, the theme.** Scripts as in Quartz, or what browsers have had since:
`<details>`, the `popover` attribute, `light-dark()` and scroll-driven animation.

**Fonts and KaTeX's stylesheet.** From Google and jsDelivr as today, or from the site.

## Decision

Proposed, and built this way:

- the explorer is option 3;
- folding is `<details>`, the menu a `popover`, the colours `light-dark()`: no script. The theme
  a reader chooses stays the attribute `saved-theme` on `<html>`, for A8's button;
- fonts (Fontsource's variable fonts, the same families) and KaTeX's stylesheet and fonts are
  files of the site, of the KaTeX version that renders the formulas.

## Consequences

- Without scripts a page has everything but the content of closed folders, whose names still
  lead to their pages.
- In a folder with very many notes the page has them all: 6.7 KB gzipped on the CT-ML Wiki, whose
  474 notes are nearly all in one folder. A folder that large is better divided, or its list
  shortened here later.
- No page contacts another host, but for TikZ's fonts (A16) and a comment thread the reader
  scrolls to. A visitor's address no longer goes to Google.
- The site serves the fonts' bytes itself (three files, 131 KB, on a first visit; more for italics,
  other scripts and mathematics), and each site's output has 1.0 MB of font files, most of which
  few pages use.
- Browsers without `light-dark()` or `popover` (before 2024) show no theme colours, or no menu on
  phones.
- Quartz's other languages are not ported: English, and Chinese on the translations.
- `explorer.sortFn` and `right` are functions and components in Quartz's layout options; here they
  are data, `folderOrder` and `recentNotes`. Sophia's order of folders is the only use of either.
