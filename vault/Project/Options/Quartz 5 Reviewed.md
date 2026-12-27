#design

> What Quartz 5 (5.0 to 5.6) has that this engine could use: each change of its release notes taken, already here, or left, with the reason. Done once, on 2026-12-26; a next major version is worth the same look, single releases are not.

> Sources: Daniel, 2026-12-26 ("Why did we not start with quartz5 actually?", "Yes, review the release notes"); `CHANGELOG.md`, `docs/getting-started/whats-new.md` of [jackyzha0/quartz](https://github.com/jackyzha0/quartz) at 5.6.0 (2026-12-23); a small vault with the cases that Quartz fixed, built with this engine; five sites built with `main` at `fa062d4`: the CT-ML Wiki, Lenticulum.jl, Sophia, LenticulumLM, Moonkale. [[Q-ADR-0003 Rebuild the engine on Astro]].

## Done with this review

| what Quartz changed | what it is here |
|---|---|
| A note that begins with `---js` ran its frontmatter as code when the site was built (5.1, security) | **The same hole**: the note's code ran. Closed, in the engine and in `tools/survey.ts`. It mattered where a site builds notes that somebody else wrote, such as a pull request |
| Pages no longer scroll sideways on phones (5.1, 5.2) | Long words and names were fine. A displayed formula wider than the screen was not: a phone shrank the whole page to it, 25 of 164 pages looked at in the CT-ML Wiki and 21 of 157 in Lenticulum.jl. It scrolls by itself now |

## Worth taking

In [[Backlog C Site Improvements]], for Daniel to choose from; all four are done ([[Backlog Done 2026-12]]):

| row | what Quartz changed | here |
|---|---|---|
| C24 | headings with `--` keep it in their address (5.1); links written as Obsidian writes them reach a heading with `:` (5.1) | `[[#Range 1--2]]` and `[[#Colon unspaced]]` miss their headings, and the build does not say so. Over the five sites 2 links miss their place, both to an exercise in the CT-ML Wiki; so the report matters more than the two forms |
| C25 | ids in an embedded note are made unique, and an embedded section brings its footnotes (5.2); a block and a heading of one name are told apart (5.3) | a footnote in an embedded section leads to the footnote of the *page*, a wrong one. A second embed of a note on a page is called circular. The five sites have one embed in all, so it is a trap rather than a fault seen |
| C26 | a canonical address on each page (5.3); text has the contrast of WCAG AA (5.3) | the only canonical links are on redirects. `--gray` has 2.4 to 1 in the light theme and 3.0 in the dark one, where 4.5 is asked for: "cited by", the source in a preview, tasks that are done |
| C27 | fonts no longer shift the page when they arrive (5.6) | with fonts 1.2 s late, layout shift is 0.15 and 0.14 on two of three pages of the CT-ML Wiki tried, where up to 0.1 counts as good; 0 to 0.006 on pages without formulas |

## Already here

- **Pages load what they use**: styles and scripts by page, the graph's and the diagrams' code on use (5.3); icons once, in the stylesheet (5.6); KaTeX's style where there is math (5.3); prefetching (5.1).
- **Links**: those to nothing published are marked and listed, drafts too (5.3); a redirect keeps its `#…` (5.4); spaces and brackets in Markdown links (5.3).
- **Order**: files are sorted, so a build is the same each time (5.6). The main column is `<main>`, an unknown language falls back to English (5.3).
- **Working from elsewhere**: the engine's checkout apart from the site's configuration, options that extend others (5.2 to 5.4).

## Left

| what | why |
|---|---|
| Fire Opal in place of Shiki, "several times faster" (5.6) | highlighting takes 0.7 to 1.1 s of builds of 20 to 100 s |
| rendering in worker threads (5.6) | Astro renders; what takes time here is the first pass, which stands apart |
| only the files that pages use are published (5.1) | what no page uses is about 1 MB over the five sites, and some of it is linked from elsewhere (`refs.bib`). A draft's pictures are published, as before |
| the plugin system, YAML configuration, doctor, lockfile, layout by slots (5.0 to 5.6) | one engine for all sites, with one configuration file ([[Q-ADR-0007 One configuration file per site]]) |
| Obsidian's themes, its markup, Bases, Canvas, Excalidraw, line breaks as `<br>`, folding headings (5.1 to 5.5) | Obsidian parity is no goal ([[Q-ADR-0002 Static, small and not bound to Obsidian]]) |
| inline footnotes `^[…]`, sizes of Markdown pictures `![a\|300](…)` (5.1) | no vault has one |
| of several notes with one name the nearest, and a note before an alias (5.4) | the build reports a link that several notes could be meant by and asks for the path. If an alias is at that address, it is taken without a word; no site was seen to have this |
| sites that open from disk (5.6), short links (5.5), addresses without accents (5.3), encrypted pages, nested previews | nobody has asked. New addresses would break links |
| the router's repairs: back and forward, extensions' elements, redirects (5.1 to 5.6) | there is no router ([[Q-ADR-0006 Client features without a router]]) |
| table of contents on folder pages (5.6) | the five sites have six folder pages with four or more headings |

## Not checked

Quartz 5 itself was not built or measured; what it does is said by its release notes. The changelogs of its plugins, which are packages of their own, were not read. Pages were looked at in Chromium alone, phones by its emulation.
