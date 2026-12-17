#overview

> The rows of the [[Feature Backlog]] that are done, December 2026, newest first: each with its
> id, what was implemented, the measurement, and where the code and the notes are.

> Sources: original to this repository; the notes and tools named in each entry.

## 2026-12-17

A4: the markdown pipeline (`engine/src/lib/markdown.ts`, the steps in
`engine/src/lib/transformers/`), ported from the transformers of Quartz's preset and run in the
same order: comments, callouts, wikilinks and embeds, highlights, arrows, inline tags, Mermaid,
GFM and smart quotes, the title heading, the table of contents, TikZ (from the site's
`.tikz-cache/`), tabs, syntax highlighting (rehype-pretty-code), block ids, YouTube and video,
heading ids and anchors, links, translations, the description, math (the site's chain of Typst,
KaTeX, MathJax and `math:` per page; `remark-math` parses math with the rest, so `$[[a,b]]$`
stays math), tables in their scrolling container. Embeds of notes, sections and blocks are
expanded once every note is rendered (`transformers/transclude.ts`); dates come from frontmatter,
one `git log` per repository, or the filesystem (`transformers/dates.ts`). The frontmatter is read
with YAML's JSON schema and normalised as Quartz does (`engine/src/lib/vault.ts`); aliases are
slugs links resolve to. Each page records the features it uses; KaTeX's and TikZ's stylesheets
are linked only from pages that use them. KaTeX is pinned to Quartz's 0.16.21. One deliberate
departure: KaTeX's macros hold within a page, not across pages (Quartz shares them per worker
thread, in an order that depends on the build).
`tools/site-json.ts` passes `math`, `dateSources` and the TikZ cache; `tools/parity.ts compare`
now also compares each article's text (whitespace aside) and its elements. Result:
[[Markdown Pipeline 2026-12-17]], no content link differs on the six sites; the text differs only
in quotes the engine closes correctly, the elements only in seven notes' loose lists (CommonMark);
what is missing is A5's and A6's. Tests: `engine/test/` (25), `tools/tools.test.ts` (one more).
Not checked: a TikZ diagram rendered anew, MathJax on a site, the table of contents and dates on a
page (A7), the dev server, the browser loads.

A3: the engine skeleton, icosahedrite ([[Q-ADR-0004 The engine's name]]), in `engine/` (Astro
7.5, its own `package.json`). A content loader (`engine/src/loader.ts`) reads the vault
(`engine/src/lib/vault.ts`: Quartz's file set, drafts left out, a slug shared by two files
reported) and renders every note with the whole vault's slugs known
(`engine/src/lib/markdown.ts`: remark with GFM, wikilinks as in Quartz's
`ObsidianFlavoredMarkdown`, links as in its `CrawlLinks` with "shortest" resolution and pretty
labels). Slugs and link targets are Quartz's, ported to `engine/src/lib/path.ts` and checked
against Quartz's own functions (`tools/slugs.test.ts`); links are written root-relative with the
base path (Q-SPEC-001 §4.5). Astro answers `/a` and `/a/` from one route, so a folder's page is
rendered at `a/_index` and renamed to `a/index.html` after the build
(`engine/src/lib/route.ts`, `engine/src/integration.ts`). A site is given as JSON
(`ICOSAHEDRITE_SITE`; without it, this vault). `tools/icosahedrite-site.sh` stands in for
`mathstruct/site.sh` (`ICOSAHEDRITE=1 tools/baseline.sh`), so the six sites' own build scripts
ran unchanged. `tools/parity.ts compare` now also compares the content links of each page
(*relinked*) and identifies broken links by target. Result: [[Engine Skeleton 2026-12-17]], every
note at its URL, every content link to the same page except where A4–A6 explain the difference.
Tests: `engine/test/` (10), `tools/slugs.test.ts` (3), `tools/tools.test.ts` (12). Not checked:
`astro dev`; link anchors; the browser loads.

A1: the six vaults surveyed. `tools/survey.ts scan` counts, per site, the syntax (outside code),
the code fence languages, callout types, frontmatter keys, translations and attachments of the
files the engine publishes (each site's `ignorePatterns`, read from its `quartz.config.ts`);
`survey.ts table` prints one column per site. Results in [[Baseline 2026-12-17]] and
[[Q-SPEC-001 What a Site Relies On]] §3: 1,505 notes; wikilinks on all six (18,759), inline math
on five (25,566), ` ```tabs ` in 327 notes, ` ```tikz ` in 72, Mermaid in 28; footnotes,
highlights and foldable callouts unused. Tests: `tools/tools.test.ts`.

A2: the parity harness. `tools/parity.ts weigh` reads a built site: every page's URL, title,
redirect, scripts, stylesheets, other hosts and links; broken internal links, a folder page checked
from both of its URLs, absolute links against the site's base path; gzipped bytes per page, static
and (`--browser N`) as loaded in Chromium. `parity.ts compare` reports URLs missing or added,
retitled pages and links newly broken or fixed between two builds (exit code 2 on missing URLs or
new broken links); `parity.ts summary` prints a table. `tools/baseline.sh` builds sites with a
given engine checkout and runs both tools. Baseline of the six sites: [[Baseline 2026-12-17]]; it
found [[QP-002 Folder pages beside a same-named note break their links]] and
[[QP-003 Links to missing notes are published silently]], and the real-site numbers of
[[QP-001 Every page downloads every feature]]. Tests: `tools/tools.test.ts` (10). Not checked:
`compare` has only run on test fixtures, not on two real builds (there is no second engine yet).
