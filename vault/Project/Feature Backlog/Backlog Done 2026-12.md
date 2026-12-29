#overview

> The rows of the [[Feature Backlog]] that are done, December 2026, newest first: each with its
> id, what was implemented, the measurement, and where the code and the notes are.

> Sources: original to this repository; the notes and tools named in each entry.

## 2026-12-29

C33 (Daniel, 2026-12-29): the columns beside a page fold (`engine/src/components/FoldBar.astro`, `engine/src/client/page.ts`, `engine/src/styles/layout.css`). Each has a button at its top that makes it a strip with that button alone, the right one from 1200px, the left one from 801; the browser keeps it for every page and site. The text stays as wide as it can be otherwise, in the middle. A page opened beside the text (`panes`) shows also where the right column is folded.

- The reader mode is gone: it hid both columns, but showed the one the mouse or the keyboard was in, which after the click on its button was the left. Both columns folded are what it was for.
- The columns begin at the top of the window, 4.5rem higher than before.
- The word in the search field is in its middle. Where the column is made too narrow for it, the field is a round button with the icon.

Checked: Chromium at 1920, 1400, 1300, 1000 and 390px: folding, a reload, the search by its key, the pane, the narrowest left column, a table wider than the text, two pages side by side, dark, print, no scripts; the CT-ML Wiki built with `main` and with this: no address lost, no link newly broken, 0.2 KB more script and data in the browser.
Not checked: Firefox, Safari, a screen reader, a page with `split`, the other sites.

C32 (Daniel, 2026-12-29): a reader chooses the language of a page at its upper right, and the choice is kept ([[Q-ADR-0027 The chosen language is kept in the browser]], accepted; `engine/src/lib/languages.ts`, `engine/src/components/LanguageSwitch.astro`). Translations may be German and English as well as Chinese (`Note.de.md`). With the new option `languages` every note offers them, and one that is not translated is shown in the original, with a line that says so. The choice on a site in another language no longer calls the original English. For Lenticulum.jl, whose Chinese notes stood in a folder of their own; there they now stand beside their originals.

Checked: Lenticulum.jl with its notes moved, mathstruct.org and the CT-ML Wiki built with and without the change: no address lost, no link newly broken; the last two have the same content on every page. At most 8.2 KB of script on a page of the wiki, of a budget of 10. In Chromium on Lenticulum.jl: each choice, the fallback, a reload, a link with `#…`, the old addresses, a phone's width, no JavaScript.
Not checked: Firefox, Safari, a screen reader, a site with German translations, a site whose own language is not English, the other sites.

## 2026-12-28

E11 (Daniel, 2026-12-28): the option `code` reads Rust (`engine/src/lib/rust.ts`). Functions, methods, types, traits, constants, macros and modules by crate, with their doc comments; the crates come from `Cargo.toml`, the modules from `mod` and `#[path]`. `` `Store::open` `` and `` `store::Store::open` `` lead to an item also where a crate gives it on from another module; a variant or field leads to its enum or struct, which is shown whole. A plain word, `` `open` ``, is a name only near the file that defines it. Rules: [[Notes about Code#Rust]].

Measured on copies with the option switched on: Sophia 772 pages of items and about 130 of files (site 20 to 42 MB, build 18 to 38 s), Moonkale about 1,350 and 336 (87 MB, 79 s). Reading Moonkale's 540 files takes 0.3 s. Of the lines in Sophia, instruments and Moonkale that a plain search takes for a function or type (15,258), 131 are not found; those looked at were inside a function, a macro or a string, or methods added to another crate's type.

Checked: no address lost and no link newly broken on Sophia; the pages of the CT-ML Wiki and Lenticulum.jl the same as before (Lenticulum.jl was built before the last changes to the rules for Rust; 15 of its lists in `code/` had another order, probably from the dates of the copied files). Samples of the links on Sophia, Moonkale and instruments, read by eye, were right but for a few, for which the rules were changed.
Not checked: every link; the items against `cargo doc`. What notes name that is no longer in the code stays without a link, and the build does not say so.

E14 (Daniel, 2026-12-28): a click on code in a text opens it beside the text ([[Q-ADR-0026 Source files open beside the page]]). A place in the code, `` `src/lens.jl:42` ``, and the line below an excerpt lead to a page of the site with the file, highlighted, at that line, and no longer to GitHub; a name leads to its symbol's page as before. On a site with `panes` both open in the pane with a plain click, and the link that was clicked stays where it was. Files that something links to have such a page, `source/<path>` (`engine/src/lib/sourcePages.ts`); option `sourcePages` within `code`, on unless switched off.

Measured on Lenticulum.jl, the only site with `code` in the checkouts here: 322 files have a page, 16 MB; the site grows from 127 to 143 MB and the build takes 152 s instead of 138 (one run each; the earlier one ran beside another build). The largest page is 62 KB compressed. No address is lost, no link newly broken; the links of 3,537 pages changed, from GitHub to these pages.

Checked: Chromium, Lenticulum.jl's site: a place, a name and from its page to the source, a second place, Ctrl and a click, the preview, a phone's width, without JavaScript, the dark theme. The click that keeps its link in place, the dev server, and a Rust and a TypeScript file on a small site of the same code, after that. The CT-ML Wiki built, its pages the same.
Not checked: Firefox, Safari, GitHub Pages itself answering `source/…/lens.jl` (as `lens.jl.html`), Rust and TypeScript on a real site.

C31 (Daniel, 2026-12-28): the graph shows kinds, directions and what is prominent (`engine/src/client/graph.ts`, `graphView.ts`; `engine/src/lib/graph.ts`).

- **Kinds.** Cards are squares in one colour, pages about code (those below `code/`) dots in another, tags rings; a legend names those the site has. The colours are the variables `--graph-card` and `--graph-code`, which a site's stylesheet can set. `static/graph.json` has the positions of the cards (`cards`).
- **Direction.** With the mouse on a node, arrows show what links to what. A relation with a type shows its direction always in a note's graph, and in the whole graph from one and a half times the zoom at which all is in view; one that reads the same both ways (*Contrasts with*) has no arrow. For this `typed` has a 1 at its end.
- **Prominence.** In the whole graph a node is as large as many notes link to it; before, its own links counted too. About 36 notes and 12 tags are shown in full with their names at first, the rest as faint dots, and more the closer one is. Names that would cover each other are left out, the less prominent first. All nodes stay visible, and a note's own graph shows all in full.

Measured as for C30: the CT-ML Wiki's graph rests after 5 s (7 before), Lenticulum.jl's after 6 s (11 before), a frame takes 71 and 90 ms (99 and 166 before), as fewer lines are drawn. The script is 9.1 KB, 0.8 KB more, loaded when the graph is opened.

Checked: the CT-ML Wiki built, no address or link lost, every page's content the same; Chromium in both themes, on that build and with Lenticulum.jl's data in which some notes were marked as cards: at rest, the mouse on a node, zoomed, a node dragged, the small graph.
Not checked: a machine with a GPU, Firefox, Safari, touch, a site with many cards, the other sites.

C30 (Daniel, 2026-12-28): the graph of the whole site is faster (`engine/src/client/graph.ts`). Nearly all of its time went into drawing the lines, as one path of thousands that cross; each is now a path of its own. Lines and names outside the view are not drawn. A frame that took longer than a step of the layout makes up for the steps missed, up to four, so that the graph comes to rest as soon on a slow machine.

Measured in Chromium without a GPU, a window of 1280 × 900 at two pixels a point:

| graph | until it rests | a frame while it moves (median) |
| --- | --- | --- |
| CT-ML Wiki (456 nodes, 5,179 lines) | 42 s before, 7 s now | 137 ms, 99 ms (now with the steps made up for) |
| Lenticulum.jl (940 nodes, 8,016 lines) | more than 45 s, 11 s | 239 ms, 166 ms |

The script is 0.2 KB larger (8.3 KB, loaded when the graph is opened). Rust was considered and would not help: the layout, all it could take over, is 4 and 8 ms of a frame.

Checked: the CT-ML Wiki built, no address or link lost, every page's content the same; its graph at rest, with the mouse on a node and zoomed in looks as before. Lenticulum.jl's graph was tried with its data on that build.
Not checked: a machine with a GPU, Firefox, Safari, touch, dragging a node, the dark theme, the other sites.

G5 (Daniel, 2026-12-28): a documentation for the users of the engine, [[Documentation/index|Documentation]], 16 pages in this vault: getting started, writing, publishing, all options and frontmatter keys, what the build's messages mean, how the engine works. What it shows is rendered by the engine on the page itself. `engine/test/documentation.test.ts` fails if an option or a colour is missing in it, or one is there that the engine does not have.

C29, found by it: code is shown as it is written. Until now the step before parsing (`ofmText` in `engine/src/lib/transformers/ofm.ts`) also changed code: a callout's source had an empty `>` line more, `[[Note#A B]]` became `[[Note#a-b|A B]]`, text between two `%%` was gone, Mermaid's `%%{init}%%` too, and a `[[` in backticks in a table took the next cell with it. The pages of the CT-ML Wiki and Sophia are the same as before; five of Moonkale's changed, two with links in code, three with a table whose cells had run together. A Typst formula that fails is now reported by the build, as KaTeX's are.

## 2026-12-27

D6 (Daniel, 2026-12-27: simple tabs, a split in the middle, side bars that can be made wider): with the option `panes`, a reader on a desktop (from 1200px) can read a second page beside the first ([[Q-ADR-0025 Pages beside the page]], accepted). A click with Alt on a link, or the button in the link's preview, opens its page in a tab of the right column, which then takes half of the width. A button beside the search shows the *statements*: the theorems, definitions and cards of the page and of those it links to, with those marked that the text in view links to. The lines at both side bars and at the pane can be moved (`engine/src/client/panes.ts`, `beside.ts`, `divider.ts`; `engine/src/styles/panes.css`). On for all MathStruct sites by the preset, each from its next build.

A page of this vault's site has at most 7.4 KB of script with it, 5.1 KB before, of a budget of 10; the pane's own 1.8 KB load when it is first open.

Checked: Chromium at 1600, 1210, 1000 and 390px, on a build of the CT-ML Wiki with `panes`, and with `split` too: opening by mouse, keyboard and preview, tabs, moving the lines, going on to another page and back, reload, reader mode. With the option off, every page of the CT-ML Wiki and Sophia is the same as with `main`.
Not checked: Firefox, Safari, a touch screen, a screen reader, sites with cards in the *Statements*.

C28 (Daniel, 2026-12-27): on a phone, the bar with the menu, the title and the search goes while one scrolls down, and is back with the first scroll up or at the top (`engine/src/client/page.ts`, `engine/src/styles/layout.css`; to 800px of width). It stays while the keyboard is in it, and does not slide where less motion is asked for.

A button of the bar that gets the focus no longer scrolls the page, by 40px before.

Checked: Chromium as a phone and as a desktop, on this vault's site (scrolled down, a little up, up, to both ends; the menu; the keyboard); Sophia built, no address or link lost.
Not checked: a real phone, Safari with its spring at the ends of a page, the other sites.

C27: until the site's fonts have arrived, a font of the reader's system stands in, stretched to the same measure (`size-adjust` and the like): Arial or Roboto for Inter, Times for KaTeX's letters (`engine/src/styles/base.css`, `math.css`). With fonts 1.2 s late, ten pages of the CT-ML Wiki, on a desktop and a phone's width, shift by 0.06 on average where it was 0.18; up to 0.1 counts as good. Pages without formulas do not move any more. Pages with many formulas in their text still do, up to 0.19 in one run: single letters differ in width, and a line then breaks elsewhere. The 0.15 of the review was measured with Inter installed on the machine, so too low.

Checked: Chromium on Linux, with Liberation Sans and Serif, which measure as Arial and Times. It costs 0.26 KB of compressed CSS. Once the fonts are there, ten pages look as before, pixel for pixel.
Not checked: Windows, macOS, iOS and Android, Firefox, Safari. Android has no Times: formulas there are as before.

C25: embeds (`engine/src/lib/transformers/transclude.ts`). Each id is on a page once: the page's own stay, one that an embed has again gets a number, and the embed's links follow it. An embedded section or block brings the footnotes it refers to, under the numbers of its note. A link in an embed to a part that is not embedded goes to its note. A note can be embedded several times, and a note can embed a section of its own; only what would embed itself is called circular. A block with the id of a heading, `^same` and `## Same`, gets the id `same-block`, and links to it lead there.

Checked: tests; the CT-ML Wiki, Sophia and Lenticulum.jl, where no page's HTML differs from `main`'s, since they hardly embed anything.
Not checked: a real site with such embeds; ids inside a picture (SVG) that is embedded twice are left as they are.

C24 from the review of Quartz 5 (the entry on wide tables below has the same number by mistake): a build lists the links to places that their page does not have, `Note#heading` and `Note#^id`, with a column in the job's summary (`engine/src/lib/anchors.ts`). The page still links to the note. A heading is also found where link and id differ in hyphens only (`A -- B`, `a:b`), for embeds too; two numbers are never taken for one. On the CT-ML Wiki it found the one note that had such a link (7S 3.79 has no exercise), on Lenticulum.jl and Sophia none; a script that reads the built pages finds the same.

C26: each page has its canonical address, the one in the sitemap; not the 404 page nor the preview of a branch. All text measured has the contrast of WCAG AA in both themes: `--gray` (2.4 to 1 before, now 5.0; 3.1 and 5.1 in the dark theme), entries of the table of contents that are not in view, and comments, keywords and parameters in code, for which Shiki's GitHub themes have too little (`engine/src/lib/transformers/codeContrast.ts`). Measured on 9 pages of the CT-ML Wiki and Lenticulum.jl with a script of its own, not with an accessibility tool.

## 2026-12-26

E10: a page for each Lean file ([[Q-ADR-0024 A page for each Lean file]], accepted), with the option `code.leanFiles`: its text and all its declarations in order, found by the search, and linked with the notes both ways (`engine/src/lib/leanPages.ts`). Tried on Lenticulum.jl: 152 pages, the largest 14 KB compressed.

Two faults found with the review of Quartz 5 ([[Quartz 5 Reviewed]]), without a row. A note that begins with `---js` had its frontmatter run as code by the build; it is text now (`engine/src/lib/vault.ts`). A displayed formula wider than a phone's screen made the phone show the whole page smaller; it scrolls by itself now (`engine/src/styles/math.css`).

E2: the engine reads the pages of Documenter.jl ([[Q-ADR-0023 The engine reads Documenter's pages]], accepted): `@autodocs`, `@docs`, `@index`, `@id`, citations and the rest (`engine/src/lib/documenter.ts`), and reports exported names without a docstring. Lenticulum.jl has switched (its pull request 234); so has LenticulumLM (its pull request 4).

E9: a statement and its formalization lead to each other ([[Q-ADR-0022 Formalizations are kept in one table]], accepted). A note with `formalizations: true` keeps them in a table; the engine shows each row at its theorem, in its note and on the declaration's page, with what differs, and reports names that the code does not have (`engine/src/lib/formalizations.ts`).

E8: a name in a note leads to its code ([[Q-ADR-0021 A name alone leads to its code]], accepted). With the option `code`, `` `lens` `` alone is a link in Julia and Lean, to the symbol's page or to a list of those of that name (`engine/src/lib/code.ts`). The reader follows import aliases (`engine/src/lib/sources.ts`), so `LC._chol` and `LenticulumCore._chol` are one function. The explorer and the graph leave out what is only mentioned.

Checked: Lenticulum.jl at `e6952e53` built with `code` on: 515 pages and 2,975 of symbols, no link newly broken by the build's own check, names tried in Chromium. About 13,300 mentions are linked, where the rule before linked those with a module only. LenticulumLM, which has no `code`, is the same file for file as with `main`.
Not checked: the other sites (none has `code`), a build in Lenticulum.jl's CI, other browsers.

## 2026-12-25

G3: the command (`engine/bin/icosahedrite.mjs`). `icosahedrite new DIR` begins a site with two notes, `dev` serves it, `build` writes it to `DIR/public`. The folder of the notes is an option now, `vault`. `mathstruct/site.sh` builds our sites with the same command, so it is tried with each of them; it still installs the engine's packages and applies the preset. It does not empty a folder that has the site or its notes in it.

Checked: a new site, built and served; mathstruct.org, wiki-template and the CT-ML Wiki through `site.sh` are the same byte for byte, and this site but for the notes changed with it. The search index was not compared. CI builds a new site.
Not checked: Windows and macOS. Until G4 it runs from a checkout of this repository, not from npm.

G2: a site's own look. `colors` and `fonts` set the engine's nine colours, for one theme or both, and its four fonts; `stylesheet` names a CSS file that every page loads last, with the font files it names (`engine/src/lib/look.ts`). A font that is replaced is neither loaded ahead nor in the stylesheet. TikZ diagrams in the dark theme and the pictures for shared links have the site's colours.

Checked: this site, mathstruct.org, wiki-template and the CT-ML Wiki are the same byte for byte, but for the search index, which was not compared. A small site with its own colours, a font file and a stylesheet: built and in the dev server, in Chromium, light and dark.
Not checked: a TikZ diagram and a Mermaid diagram in other colours. Highlighted code keeps GitHub's colours, Mermaid its font, and the shared pictures Inter Tight.

C24: a table too wide for its column goes on over the right bar, up to the window's edge, instead of scrolling in the middle of an empty screen. Only a table whose words cannot be narrower does so; it hides the bar beside it while it passes. What still does not fit scrolls as before (`article.css`, a few lines in `page.ts`).

Checked: this site in Chromium, light and dark, 1100 to 1920 px wide. At 1920 px 8 of its 54 tables scrolled, now none; at 1440 px two still do, by up to 59 px. The CT-ML Wiki has one such table in 91, inside an exercise.
Not checked: Firefox, Safari. Tables inside a box (an exercise, a callout, a list), in side-by-side pages and beside a rail of cards scroll as before, and so do all below 1200 px.

G1: what is MathStruct's is in a preset ([[Q-ADR-0020 One engine for everyone with a MathStruct preset]], accepted). `mathstruct/preset.ts` holds the search sites, the people's pages and the wordmarks, `mathstruct/static/` the icon and the picture of a shared page; `site.sh` puts them under every site's own options, so no site changes. An option `extends` does the same for anyone's shared options. The engine's defaults name no organisation: no wordmark, no other sites, bylines without links, an icosahedron as the icon. `wordmarkStyle` and `wordmarkHref`, which no site set, went; a wordmark is now an SVG file with a label, an address and a size.

Checked: this site, mathstruct.org, wiki-template and the CT-ML Wiki built before and after. All 613 pages are the same but for a class name without a use, and so is every other file but the stylesheet, which is 0.8 KB smaller. A site without the preset names MathStruct only in the footer's link to the engine's repository. Looked at in Chromium, light and dark.
Not checked: the other sites; the search index was not compared.

E7: examples that run ([[Q-ADR-0019 Examples run at build time and their results are committed]], accepted). With the option `examples`, a block ` ```julia @example name ` is run when the site is built and what it prints and gives is shown below it, a picture if it has one (`engine/src/lib/transformers/examples.ts`, `engine/src/lib/examples/run.jl`). The results are committed in `.example-cache/`, so that a build job needs no Julia; one that fits neither the blocks nor the files they depend on is not shown.

Checked: with Julia 1.13.4, text, warnings, errors, a picture, `include`, loops and a module; a small site built twice, the second time without running anything; in Chromium. Without the option the CT-ML Wiki, LenticulumLM and Sophia are built as before, but for 0.16 KB more (58 bytes compressed) in the stylesheet of code.
Not checked: a real package, since Julia's package server cannot be reached from here; Windows. No site has the option on.

## 2026-12-24

F11: program cards in the learning app, live since 2026-12-24, as [[Q-ADR-0018 Program cards run in a frame made by the app]] has it. *Start* runs the site's module in a sandboxed frame that the app writes; its grade is stored at once with the seed, the card stays to show what was right, and *Next* goes on. The module is kept for a life without a network. The app's script grows from 35.9 to 38.9 KB, before compression.

Checked: a browser test there with a card that tries to reach the app and the network, online and offline, in Chromium; this site's two cards played in the built app in Chromium (light, dark, a phone's width), Firefox 162 and WebKitGTK 2.52.
Not checked: Safari itself, phones, screen readers. The app does not list this project's site, the only one with such cards.

F10: reviews in Moonkale, merged there on 2026-12-25. An opt-in extension asks the collections the sites publish (`static/items.json`, [[Q-SPEC-003 Items, Decks and Events]]), with the app's dates and grades; its history is exported and imported as the app's file. The shared histories of `MathStruct/Learning` are a test there too. Published HTML is rebuilt from a list of what is allowed before it is shown (Moonkale's ADR-0033, proposed).

Checked: a browser suite in Chromium against made-up collections, and 30 exercises of the CT-ML Wiki's built files answered there. What else was run is in Moonkale's backlog.
Not checked: its desktop and Android apps, Firefox, Safari, the live sites.

F9: learning paths. A note says what it requires by a typed edge, `edges: [{ to: "[[Functor]]", type: requires }]`; `static/items.json` has these of the pages with items, step by step, also through pages without items ([[Q-SPEC-003 Items, Decks and Events]] §9). The app (`MathStruct/Learning`) makes three things of it: new cards come after those of what their page requires; a chosen collection says what it builds on that is not chosen, with a button to add it; an open item lists what its page requires, with links and how many cards there are begun, before its solution (Q-ADR-0011 §2). So the goal is the collection a learner chooses, and nothing is locked. The app also leaves out items it cannot ask, such as program cards (§8.3).

It is a rule that can be explained, not an estimate: nothing is recommended by how well a topic is known. The CT-ML Wiki's 30 chapters of exercises declare theirs.

Found by them: on a page with typed edges and long contents, *Related* ran into the backlinks, and with long contents alone the right column ended below the window (7S Chapter 3 at 1300 × 900: by 210 px). The edges now take the height they need, up to a third, and the contents shrink as far as needed.

Checked: a test in each repository and the app's browser test; a small vault built by the engine and read by the app in Chromium; the CT-ML Wiki's files are as before.
Not checked: other sites; Safari, Firefox, phones, screen readers.

`wiki-template` on icosahedrite. What its own Quartz component showed are three options of the engine: `statuses`, a site's own words for a note's `status`; `sourceUrl`, for a link from each note to its Markdown; `shortcuts`, the headings a note leads to below its title. Without them pages are as before, but for the class of a note's status.

Checked: its 13 addresses are kept, and the text of the pages is that of the live site but for one fold that is a `[!solution]` now; its own checks. Looked at in Chromium, light, and dark at a phone's width.

F5, the engine's side: program cards ([[Program Cards]], [[Q-SPEC-003 Items, Decks and Events]] §8). A flashcard with a fenced block `program <name>` runs the site's module `site/flashcards/<name>.ts` with the block's parameters; `engine/src/lib/programs.ts` makes each module into one file with esbuild, and `client/programs.ts` loads it when the card is opened. They are items of the kind `program`; Anki's file leaves them out.

Two examples on this project's site: arrows to compose (1.8 KB) and an element to follow through maps (2.2 KB). Played by a script in Chromium, light and dark, 40 answers, right and wrong ones. The app does not run them yet (F11). Not checked: a screen reader, a phone, other browsers.

A12, the engine's side: with the option `pages`, a site's own Astro pages are built with the notes (`ownPages` in `engine/src/integration.ts`), each in place of the note at its address. `MATHSTRUCT.md` has the four steps for mathstruct.org, whose repository is not changed yet.

Tried on a copy of mathstruct.github.io with these steps: 3.6 s for the site in place of 8 s, no address missing, and 15 of its landing pages and 6 of its other pages look the same in Chromium pixel for pixel, but for the animation of the front pages and two labels on Sophia's page ("DEFINITIONA" now has its space). The addresses of `[slug].astro` pages are not in the list that C13 compares; the notes behind them are.

E6: the option `code.ref` names the branch, tag or commit of the code that a build fetches. A branch of the vault can set another one, and its preview (C20) shows that. Checked: fetching a branch from GitHub; not a preview with it.

E5: `@file` fences work in the tabs that exist, each with the link to its source; Julia and Lean by symbol, other languages by region or lines. Checked on a small vault.

E3: ```` ```@file src/lens.jl#lens ```` shows a definition, a region or lines of a file, with a link to its place on GitHub. Of lines the build says when they are not those they were, by a hash written behind them.

E4: see E1; `edges: [{ to: "[[Lenticulum.lens]]", type: implements }]` in a card or a page leads to the symbol, which lists it under "Implemented by".

E1, E4: with the option `code`, names of symbols in the notes lead to pages with their signatures and docstrings, `code/<module>/<name>`, and names of files to GitHub (`engine/src/lib/code.ts`, `sources.ts`; Q-ADR-0017). The definitions are read from the text of the Julia and Lean files, so a site's CI needs neither. The pages are notes to the engine: they have backlinks, previews, typed edges and a place in the graph.

Tried on Lenticulum.jl: 115 files read in 0.3 s, 3,700 definitions, every block closed where it should; 87 symbols that the vault names got pages, 232 notes got 712 links, and no note's text changed otherwise. The site itself has not switched it on. Not found: what macros define.

C20: with `SITE_BRANCHES="wip/* draft/*"`, a site's build publishes its unmerged branches at `/b/<branch>/` too (`mathstruct/branches.sh`), each with its own notes, configuration and search. Their pages have a banner that leads to the same page on the site or another branch, and `noindex`; the pages of the site itself carry nothing for it. A branch that does not build is left out and named. `MATHSTRUCT.md` has the workflow a site needs.

Otherwise than planned: open pull requests are not built, as a fork's configuration would run with the deployment's rights; their branches are if they are the repository's own and fit a pattern. Every deployment builds all branches again (the CT-ML Wiki takes 30 s for each); a cache can follow if a site has many. C13 does not look at previews.
Checked: a small repository with a branch that builds, one that does not, one merged and one that fits no pattern; the banner in Chromium. Not checked: on GitHub, no site uses it yet.

F3: a site publishes each deck as `static/anki/<deck>.txt` too, which Anki imports (`engine/src/lib/anki.ts`). Formulas go to Anki's MathJax, gaps become its clozes (one card for each), diagrams are drawn in the card, hints fold, and each card links to its page. An item keeps its address as Anki's `guid`, so that importing again changes cards and leaves their dates.
Items of other sites are not in the file; the build says how many. The file names Anki's own note types, "Basic" and "Cloze": Anki in another language calls them otherwise, and they are chosen in the import dialog then.

Checked: a test; a deck of four items with Anki 26.11 (the Python package): imported, imported again (all four found as duplicates), and the seven sides rendered with MathJax in Chromium. Not checked: AnkiDroid, AnkiMobile, dark mode.

C9, not built: the local graph as SVG in every page. Since A8 the panel is closed until a reader opens it, and loads nothing before. The SVG would add 0.5 KB to a page of the CT-ML Wiki (median, gzipped; a tenth of the pages 1 KB and more) to save one load of 24 KB (script and `graph.json`) for those who open it.

C14: with the option `socialImages: true`, each page has a picture for where its link is shared: the title with the first diagram, or the first formula (`engine/src/lib/socialImage.ts`). Letters are outlines from the site's font, MathJax's and TikZ's, so the picture is the same on every machine. Off by default.
A title in a script that the font lacks, such as Chinese, keeps the site's own picture.

Measured on the CT-ML Wiki: 445 pictures, 7 MB on the server, about 10 s of the build; nothing for a page. 53 of its 54 diagrams can be drawn, the other page shows its formula. Not checked: how another service shows them.

C7: with the option `related: 5`, a page names up to five notes that belong with it and have no link to it, under "See also": those that the same notes link to, that link to the same notes, or that share its tags, each counted by how rare it is (`engine/src/lib/related.ts`). Off by default.

Tried on the CT-ML Wiki: Lens gets Backprop as Functor, Para Construction, Bayesian Updates Compose Optically; Monad gets Day Convolution, but also Functor and a page of exercises. 0.1 KB a page. Whether a site wants it is for its author to judge.

D7: `compare/a/b` shows two pages side by side: pairs that a page names (`compare: ["[[b]]"]`) and pages with a `contrasts` edge, which link there from their relations (`engine/src/lib/compare.ts`). Static, no script.

Not built, as nothing asks for them yet: pairs that a reader chooses, `[[a]] vs [[b]]` in a text, a note in two branches. Checked: two tests, a small vault.

D5: the right column of a split page has what the page has a typed edge with, by type: each closed, with its title; open, with its text, edges and tags. The cards that the text in view links to are marked (`IntersectionObserver`).

Checked: a small vault in Chromium. No site is split yet.

D4: a page with `layout: split` in its frontmatter, or any on a site with `split: true` that has typed edges, has a wide right column. The line between it and the text can be moved with the mouse or the arrow keys, and stays where it was for that page.
On a tablet and a phone the column is below the text, as before. No library; 1.6 KB of script, only on split pages.

Checked: a small vault in Chromium. The two columns scroll apart from each other. Not checked: dragging with the mouse (the keys were); Safari, Firefox.

D1: cards ([[Q-ADR-0016 Cards have ids and typed edges]]). `.card` files are read beside the notes, listed at `cards/<tag>` and `cards/`, searched and linked to by name; `page: true` makes one a page. Cards and pages have typed `edges`; `mathstruct/format-cards.sh` gives ids.
The graph's file `static/graph.json` has the typed edges (`typed`), so there is no second file.

Checked: five tests; a small vault; the CT-ML Wiki's 533 files are the same but for asset names. No vault has a card yet. Not checked: Moonkale opening a `.card`; the other sites.

D2: a `card` fence shows a card in a note, with its text, edges and tags; two names show both, with the edge between them (`fillCards` in `engine/src/lib/cards.ts`). `![[card]]` embeds one as it does a note.

Checked: a small vault in Chromium. A page named in a fence is shown by its description.

D3: a page and a card show their typed edges by type, from both ends ("Generalizes", "Generalized by"), and the backlinks leave these out. The graph has the cards, and shows what an edge says while the mouse is on one of its ends.

Checked: tests; a small vault in Chromium, the graph with its labels too.

C10: the search shows what its results can be narrowed to: cards, how finished a note is (C15), and the six most frequent tags, each with its count. Not in the index: the type of an edge, which the graph and the pages show.

Measured on the CT-ML Wiki: 10 KB of filters, loaded with the first search. Checked: both sites in Chromium.

C17: KaTeX's fonts are cut to the characters that a site's formulas show, one subset for all its pages (`engine/src/lib/mathFonts.ts`). The stylesheet names those characters, so that a preview of another site's page can load that site's fonts beside them.
Typst's formulas are SVG and have no fonts; those of the TikZ diagrams were chosen by use in A16 and are not cut.

Measured on the CT-ML Wiki: 260 KB of fonts become 203 KB, a page with formulas loads 60 KB in place of 86 KB (mean of 44), the stylesheet grows by 0.6 KB. The 44 pages are the same to the pixel in Chromium.
A formula with a character new to the site gives the fonts new names, so readers load them again. Not checked: a preview across two sites; Safari, Firefox.

C23: `<lean:CategoryTheory.yoneda>` in a text, for example at the end of a theorem, is a badge that leads to the declaration in Mathlib's documentation; `[text](lean:…)` is a link to it (`engine/src/lib/transformers/links.ts`). The documentation's search finds the file, so a note need not name it.

Checked: a test. Not checked: that the address answers, since its host is not reachable from here. No note has one yet.

C18: a page prints as its text alone, light, without columns, comments and paths; theorems, diagrams, formulas and code are kept on one page where they fit, and long lines of code are broken. A fold prints as it stands: a reader opens the hints and solutions wanted, then prints.
0.3 KB of CSS in `engine/src/styles/layout.css`.

Checked: the wiki's Adjunction as PDF from Chromium with the dark theme on. Of tabs only the one open is printed. Not checked: Safari, Firefox.

C15: `status: stub`, `growing` or `evergreen` in frontmatter is a badge beside the date; other values, which decisions and problem notes use, show nothing. The filter in the search comes with C10.

Checked: a small vault in Chromium. No site's note has one of the three yet.

C11: a site names the folders and tags that have a feed of their own, `feeds: ["blog/", "#topology"]`: `blog/index.xml` and `tags/topology/index.xml`, with the whole text of the ten newest notes. Formulas are MathML, a diagram is a link to the page, addresses have their host
(`engine/src/lib/feedContent.ts`). Asked for by name, since every folder and tag of a site would be hundreds of files. The site's own `index.xml` is as before.

Checked: tests; a small vault. Not checked: in a feed reader.

C8: a note declares reading paths in its frontmatter, `path: ["[[Set]]", "[[Function]]"]`, or several by name. It lists their notes in order, and each of these has links to the one before and after, with its place in the path
(`engine/src/lib/paths.ts`, `components/ReadingPaths.astro`). The parts count as links of the note that declares the path; a name that is no note is reported. No script; the style is loaded by the notes in a path.

Checked: two tests and a small vault in Chromium. No site has a path yet; the stages and tracks of the wiki's Start Here could become some.

C21: formulas and diagrams are copied as they are written. A selection has `$…$` in place of each formula; a formula that stands alone or a diagram shows a button for LaTeX and Typst, or TikZ, while the mouse is on it. The vault's macros (C3)
are written out in the copy. The page has the language a formula is written in; `tex2typst` (20 KB) is loaded for the other one when asked (`engine/src/client/copySource.ts`, `copyButtons.ts`).

Measured on the CT-ML Wiki: 0.9 KB of script on pages with formulas; the sources add 0.3 KB to a page (median, gzipped) and 3 % in all, at most 4.7 KB. CeTZ is not drawn: no note uses it, and Typst would fetch its package from another host.
Checked: a selection, a formula in both languages and a diagram in Chromium. The translation is not always right: `\xrightarrow` came out as no Typst. Not checked: pasting into other programs; Safari, Firefox; touch.

C12: in CI, a build adds a table to the job's summary: links to nothing published, notes that no note links to, notes without a link (`engine/src/lib/health.ts`). Elsewhere, a line in the log. Cards and symbols join it with D1 and E1.

Checked: two tests; the CT-ML Wiki, which has none of the three. Not checked: the summary as GitHub shows it.

C19: the preview of a link to a theorem, a citation, a list item or another block shows that block, under the title of its note, instead of the whole page. Links to headings and pages as before. It is one more function in
`engine/src/client/preview.ts` (2.1 KB, loaded on use) and needs no fragments or anchor positioning: the page of the target is fetched, as it is anyway when it is followed. Symbols (C5) and later cards have it too.

Checked: five kinds of links in Chromium. Not checked: Safari, Firefox. No preview for keyboard or touch, as before.

C4: a bibliography from BibTeX or Hayagriva, citations in the text, the references below, and a note that lists all works with the notes that cite them ([[Q-ADR-0015 Citations as Pandoc writes them]], proposed;
`engine/src/lib/bibliography.ts`, `transformers/citations.ts`). Previews of citations come with C19.

Checked: five tests; Lenticulum.jl's `refs.bib` in a small vault: all 269 works, the names and titles of the 263 with authors as its own script writes them; the CT-ML Wiki as before. Not checked: a Hayagriva file of any size;
the other sites. Lenticulum.jl goes on with its script until it is switched.

C3: macros for every note of a vault, in `macros.tex` (KaTeX, MathJax) and `macros.typ` (Typst) in its root ([[Q-ADR-0014 Macros are a file of the vault]], proposed; `engine/src/lib/transformers/macros.ts`). With it C5, below. A vault without
the files builds as before: the CT-ML Wiki's 533 files are the same but for the name of a stylesheet.

Checked: five tests; a small vault with both files in Chromium. Not checked: a real vault with macros, since none has any; the other sites.

C5: a symbol leads to its definition: the first link in the comment behind its macro. `notation: true` in a note lists what it uses, `notation: all` everything. In KaTeX's formulas only.

A16: TikZ's fonts from the site (`engine/src/styles/tikz-fonts/`), so no page needs another host but for a comment thread. The 140 fonts of `node-tikzjax` are converted to woff2; a site gets those its diagrams name (the CT-ML Wiki: 21,
372 KB), and a page loads those of its own. Items with a drawing are now `offline: true` ([[Q-SPEC-003 Items, Decks and Events]]). With it, the table of contents is hidden on narrow screens, as was meant.

Checked: the wiki's 53 drawings on 51 pages, pixel for pixel as before in Chromium, without a request to another host; the size budget.
Not checked: the other sites; Safari, Firefox; the learning app with a drawing and no network.

F8: "don't know, keep it hidden", in the app (`MathStruct/Learning`). The answer and its pauses came with F6; now there is a list of what is open, with since when, how often tried and when it returns, and each can be
tried before its day. An open item offers its hint before its solution. What an item requires is not offered yet: no note declares it (F9); until then the exercises' own links to the notes serve.

Checked: 15 tests; the list, an early try, solving and undoing it in Chromium; the CT-ML Wiki's exercises on the list.
Not checked: a phone, Safari, Firefox. No item of the wiki has a hint yet; that was tried with a made-up one.

## 2026-12-23

F6: the app on the web, in `MathStruct/Learning`, for `learning.mathstruct.org`. One chooses decks or pages of the sites; the app asks their cards, shows what is hidden on request, takes a grade, and says when the card returns.
It has undo, hints, "don't know, keep it hidden", "not now", keys, a number of new cards a day, and a backup file. It works without a network, can be installed, and stores nothing before the first choice. A site's own changes are
taken over at each start; a card whose text changed says so. Published HTML cannot run scripts there (a content policy).

Checked: 14 tests; in Chromium, with a small site of its own, choosing, answering, no network, a change of the site, backup, deletion; the CT-ML Wiki's first chapter (50 exercises added in 1.3 s, 0.5 MB kept); gaps in text and in a
formula from the engine; light and dark, phone and desktop. A first visit is 64 KB, 48 of them the font.
Not checked: Safari, Firefox and any phone; installing; a screen reader; TikZ drawings, whose fonts are not kept for offline use.

F4: the app's core, in the same repository: events and their file, dates by FSRS-6, the day's queue, the history in IndexedDB. Checked against the Rust crate `fsrs` 7.0.0 (15,000 dates, two on the edge of rounding) and with 21
shared histories. The storage was tried on one phone, Android 13 with Firefox 149: 10,000 events are read in 219 ms, their dates take 35 ms, lasting storage was granted.
Not checked: that a phone keeps the history for more than a day; an iPhone.

F2: items and decks ([[Q-SPEC-003 Items, Decks and Events]]). A site publishes what its notes offer to a learner: flashcards, and exercises, theorems and definitions
where the frontmatter asks for them (`items: [exercise, theorem, definition]`), as `static/items.json`, a file for each page, and its `decks/*.yaml` as `static/decks.json`.
The items are taken from the page's own tree, so they show what it shows, with full addresses and without scripts. `\cloze` now leaves a mark in the page's formula, which is not seen.
The build lists what is asked for and cannot be an item. Code: `engine/src/lib/transformers/items.ts`, `engine/src/lib/items.ts`, `engine/src/pages/static/`, `engine/src/styles.ts`.

Checked: a copy of the CT-ML Wiki with all kinds asked for gives its 461 exercises and 9 of its 75 theorems; the others lack an id, or a proof and a name. 5.4 MB on 36 pages,
279 KB compressed, at most 31 KB for a page; the list is 4.6 KB compressed. Shown on a page of another host with only the published files, four of them look right.
Two builds give the same item files. The pages of six sites (CT-ML Wiki, lenticulum.jl, Sophia, LenticulumLM, mathstruct.github.io, Moonkale) are byte for byte those of `main`.
Budget: at most 4.7 KB of 10 KB. The dev server follows changes of a deck.
Not checked: MathJax's styles on another host; Typst; items with Mermaid or tabs; FiniteFields, ModularEIT.jl, mage-game.

F1: flashcards in the notes ([[Q-ADR-0013 Flashcards are callouts and decks are lists]] §1). `> [!flashcard] Front` is a `<details>`, closed, with the front as its
summary; its hint stands below it. Without a title it is a text with gaps, shown in full: `==…==`, or `\cloze{…}` in a formula of KaTeX or MathJax. A card with nothing to
ask, or no back, is reported by the build. `==…==` may now hold formulas, links and `=`, and what is marked begins and ends without a space. No script;
the stylesheet of the theorems grows from 227 to 245 bytes compressed. Code: `engine/src/lib/transformers/theorems.ts`, `ofm.ts` (`highlight`), `math.ts`.

Checked: the CT-ML Wiki, Lenticulum.jl, Sophia, LenticulumLM, mathstruct.org and Moonkale built with `main` and with this: every file is the same but for that stylesheet's name.
A page with cards in Chromium, light, dark and at a phone's width; a link opens its card. The same site must not be built twice at once: Moonkale's script links
`sophia` into its checkout and removes it at the end, so one of two builds lacked files.
Not checked: other browsers; FiniteFields, ModularEIT.jl and mage-game; Moonkale, Obsidian and GitHub showing a note with cards.

A redirect keeps the `#…` of the link that led to it (no row; found when the CT-ML Wiki's solutions moved to their exercises). An alias page leads on
with one line of script, and with the refresh it had only where scripts are off: a refresh drops the `#…`, and the two would race. Code:
`engine/src/pages/[...slug].astro`; `tools/tools.test.ts` checks that `parity.ts` still reads where such a page leads.

Checked: the CT-ML Wiki built with `main` and with this differs in its 31 redirect pages only, and they lead where they did. In Chromium,
`Solutions/7S-Chapter-6-Solutions#solution-610` arrives at the solution, open; without scripts at the top of the page; "back" works, and so does a preview of such a link.
Not checked: other browsers; other sites.

C2: proofs, hints and solutions that fold, and exercises ([[Q-ADR-0010 Proofs, hints and solutions fold]]). `> [!proof]`, `[!hint]` and `[!solution]` are
a `<details>`; a proof is open, the others closed, unless `+` or `-` says otherwise. `> [!exercise] 3.9` is shown and
counted as a theorem is, with a count of its own, and may hold its hints and solutions. Links to their ids are named and open them,
and a preview shows a closed solution's text. Code: `engine/src/lib/transformers/theorems.ts`, `engine/src/styles/theorems.css`.

Two fixes went with it: an id on a line of its own at the end of a theorem's quote is the theorem's (it went to the paragraph above);
a callout within a callout has its title apart from its text.

Checked: six sites built with `main` and with this have the same files, but for the hashes in the names of scripts and styles
and the search index, which was not compared; no note uses the new kinds yet. In a copy of the CT-ML Wiki, 33 proofs and the 38 exercises of 7 Sketches, chapter 3, in the
new form: seen in Chromium, wide and as a phone; links, previews and embeds of solutions work. No script is added to a page; the previews' own, loaded on use, grows by a line.

Not checked: Moonkale, GitHub, other browsers, ModularEIT.jl, mage-game and FiniteFields. The notes themselves are not changed.

## 2026-12-22

C1: theorems ([[Q-ADR-0009 Theorems are callouts with an id]]). `> [!theorem] Yoneda` with an id is shown as "Theorem 3 (Yoneda)." before its text; so are
lemmas, propositions, corollaries, conjectures (one count through the note), definitions, examples and remarks (by
name). A link `[[Note#^thm-yoneda]]` reads "Theorem 3 (Yoneda) in *Note*", also in the words around a backlink, in
the search and in descriptions. The words are English, German or Chinese, by the language of the note. Code:
`engine/src/lib/transformers/theorems.ts` (pass 1), `engine/src/lib/references.ts` (pass 2), `targets` of the index
([[Q-SPEC-002 The Two Passes and the Index]] §2).

A link in a table is named the same way (fixed after C1 was merged: it read as the note's title).

The build now warns of a block id used twice, and of a link or an embed whose block is not there. A link to an id with
capital letters works; before, the browser did not find it, and an embed of it showed only a link.

Checked: six sites built with `main` and with this have the same content, file for file; no note uses the new kinds
yet, and none has a missing block. Six notes of Lenticulum.jl and the CT-ML Wiki, turned into the new form in a copy: Lenticulum.jl's
numbers come out as counted there by hand. The dev server follows a number that changes. No script is added, and a
page with a theorem loads one small stylesheet.

The Lean badge is now C23. The notes themselves are not changed.

C6: contextual backlinks. Under each backlink stand the words around the link: its sentence, or up to 200 characters
of it, or the row of a table. Of a note's links to the page, the first counts that says something: three words or
more beside links, so "Related: A, B" gives none, and a note with nothing better is listed by its title only.
Formulas are MathML, which needs no stylesheet or font of KaTeX's on the page; Typst's are shown as their source. Code:
`engine/src/lib/transformers/linkContexts.ts` (pass 1), `backlinks` of the index
([[Q-SPEC-002 The Two Passes and the Index]] §2), `engine/src/components/Backlinks.astro`.

The backlinks take the space that the table of contents leaves in the right column, and on a phone a row of their own.

Measured on six sites, `main` against this, in the HTML of the pages (no script, no request more):

| site | backlinks with a context | bytes per context | median page, gzip | largest, gzip |
|---|---|---|---|---|
| CT-ML Wiki | 4,631 of 5,584 | 421 | + 0.6 KB | + 5.2 KB (`Category`, was 15.8 KB) |
| Lenticulum.jl | 2,584 of 3,367 | 175 | + 0.2 KB | + 2.8 KB |
| Moonkale | 3,334 of 3,998 | 148 | + 0.1 KB | + 2.1 KB |
| Sophia | 1,945 of 2,347 | 152 | + 0.1 KB | + 2.2 KB |
| LenticulumLM | 60 of 94 | 150 | + 0.05 KB | + 0.5 KB |
| mathstruct.org | 10 of 10 | 91 | 0 | + 0.2 KB |

Checked: nothing but the backlinks and the stylesheet's name differs on these sites, no URL is lost.

C22: the two-pass build ([[Q-SPEC-002 The Two Passes and the Index]], [[Q-ADR-0008 Pass 1 renders, pass 2 fills in]]).
Pass 1 renders each note; one index is made from all of them (aliases, links, backlinks, published files); pass 2
fills in what depends on other notes. The shell and the graph read the same index. Code:
`engine/src/lib/siteIndex.ts`, `engine/src/lib/pages.ts`.

The row also named theorem numbers, card ids, typed edges, contexts of backlinks, co-citation and hover fragments.
None is in the index yet: each comes with the row that reads it (C1, D1, C6, C7, C19; Q-SPEC-002 §4).

Three defects went with it: a page did not load the styles and scripts of a note it embeds (a formula in
an embed had no KaTeX stylesheet); an embed by an alias showed only a link; a link to an alias went through the
redirect page, which loses the anchor, and was no backlink of the note.

Checked: six sites built with `main` and with this. Five have the same HTML and graph, byte for byte;
mathstruct.org too when both build the same clone (undated notes take the file's date). So no site has met the three
defects; they are tested on small notes. The dev server follows a new note and a changed alias.

C13: a published URL stays. Each build writes `static/urls.json`, the list of its pages and attachments; the
next one reads the list from the live site and stops if a URL would be gone without a redirect, or if
links by name have stopped working because a second file has got the name. A moved note keeps its URL by an
alias; a URL that is to go is named in the new option `removedPaths`. It fails in CI on the default branch
and on pull requests to it, and warns on other branches (`ICOSAHEDRITE_URLS` decides otherwise). Code:
`engine/src/lib/publishedUrls.ts`.

It is a part of the build and not `tools/parity.ts compare` in CI, as the row had it: the sites deploy in
four ways, and so none has to change its workflow or download its old pages. What differs from the row: a
link to a page that never was is only listed (A15), not an error; tag pages may go, as one goes with
its last note; a site that cannot be reached is a warning. What a site's own script adds after the engine is
not in the list.

Checked: six sites built against the live ones, by their sitemaps, since they have no list yet: none of 1,858
notes is lost. A copy of Sophia with a deleted note and a second file of a linked name stops; with a
moved note that has an alias, and with `removedPaths`, it builds. The first-parent history since November has
9 commits on the six sites that delete or rename notes, 7 of them on Lenticulum.jl; not all of them concern
published notes. In GitHub's CI it has run on this
repository's site; the others follow with their next build.

A15: links whose target the build does not publish ([[QP-003 Links to missing notes are published silently]]).
A build ends with a list of them, a line for each note, and says when a name fits several files; the dev
server names those that are new. On the page such a link is its text with a dotted underline and "Either
this page is private or doesn't exist." on hover; an image that is missing is listed and stays as it is.
Published is what the build writes, plus the new option `addedPaths`, for pages that a site's own script
adds after the engine (mathstruct.org's `landing/`). Code: `engine/src/lib/brokenLinks.ts`.

Checked on eight sites against `tools/parity.ts`, which looks at the built files: the links it finds
broken with the engine before (Moonkale 56, Sophia 16, Lenticulum.jl 5, LenticulumLM 1, none on the CT-ML
Wiki, ModularEIT and mage-game) are the ones now marked, and no working link is. mathstruct.org needs
`addedPaths`, or 12 working links to `landing/` become text. Most of the broken links are one of two kinds:
a name that two files have, which resolves to neither, and notes left out by `ignorePatterns`. Pages load no
more script than before. Not looked for: an anchor its page does not have, links in the shell around a
note, and links written as a full address.

A13: Quartz is retired. Removed: `quartz/`, upstream's `docs/`, workflows and templates, the preset
(`mathstruct/config.ts`, `layout.ts`) and 526 npm packages; the root `package.json` is that of
`tools/` alone. The last commit with Quartz is `1da9008`; `mathstruct/site.sh` stops at a site that
still has Quartz's configuration and says how to hold the engine there. What took the place of what:

- `static/contentIndex.json` is no longer published. The search index is made from
  `static/searchNotes.json`, which the build removes again.
- The answers of Quartz's slug and link functions are recorded in `engine/test/quartzPaths.json`,
  and `engine/test/path.test.ts` holds the engine to them.
- `tools/budget.sh` builds this repository's site where it built Quartz's docs.
- `README.md` and `MATHSTRUCT.md` are written anew.

Section B ([[Backlog B Bridge]]) is dropped with it. The clean-up after A11 had left a test that read
the removed `tools/sites/`: Node's test runner reports a suite that throws, but counts no failure and
exits with 0, so neither the gates nor CI stopped at it. The test is gone.

A11: the six sites switched, each by the merge of one pull request (Sophia 24, Moonkale 46,
LenticulumLM 1, Lenticulum.jl 47, CT-ML Wiki 1, mathstruct.org 35) and checked as deployed: no URL
of an old sitemap is lost ([[The Switch 2026-12-22]]). `tools/sites/` is gone, the same files being in
the sites, and so is `ICOSAHEDRITE=1`: `tools/baseline.sh` builds a site with the engine it is
configured for. FiniteFields, a seventh site that no list here named, is a pull request of its own;
the search of every site now includes it.

A14: this vault as a site, <https://mathstruct.org/Icosahedrite/>: `vault/index.md`, and
`.github/workflows/deploy.yaml`, which builds and deploys it on every push to `main`. The address is
the repository's name, since GitHub Pages serves a project there. Not checked: the deployment, which
runs first when this is on `main` and needs GitHub Pages switched on with the source "GitHub Actions".

A10: the size budget in CI. `tools/budget.sh OUT_DIR SITE_REPO…` builds Quartz's docs
(`tools/docs.config.ts`) and the given sites with the new engine, weighs them and fails if a page is
over the budget of [[Q-SPEC-001 What a Site Relies On]] §6; the job `budget` of
`.github/workflows/mathstruct.yaml` runs it with the CT-ML Wiki, the site with the most features.
`tools/budget.ts` checks every page by the files it references (10 KB of script, 30 KB on
a page the engine does not build; the files of a feature only where it is used, and there always),
and the largest page of every kind in Chromium
(`tools/parity.ts weigh --browser kinds`: script and fetched data, KaTeX's fonts, nothing of the
search or the graph before they are used, no file that answers 404).

The harness itself had two faults that would have hidden everything: `--browser` served a site at `/`,
where none of the new engine's scripts load, and the modules a script imports were not counted. With
them a median note has 3.4 KB of script, not 3.2 (CT-ML Wiki 3.9, not 3.7). No number in
[[Client Features 2026-12-22]] came from `--browser`.

Found by the check and fixed in the engine: a page whose only code blocks name no language had no
style for them and no copy button (5 pages on Sophia, 9 on Moonkale, 7 on
Lenticulum.jl); a page with highlighted code
only in its text loaded the copy buttons' script. Result (2026-12-22, Chromium in a Linux container):
all six sites and the docs are within the budget: the engine's pages have at most 4.8 KB of script,
mathstruct.org's landing pages, which it does not build, 13.8 KB; the docs built with Quartz fail it with 263 KB. Against
the builds of A9 no page's content differs; against Quartz no URL or file is missing and no link newly
broken. Cost: nothing on a page. Tests: `tools/tools.test.ts` (4), `engine/test/markdown.test.ts`
(more in two). Not checked: the job on GitHub before its first pull request.

A9: the site interface. `mathstruct/site.sh` builds a site that has a `site.config.ts` with the new
engine, any other with Quartz as before; arguments, `.tikz-cache/`, `static/` and the sites' own
`build.sh` are unchanged ([[Q-ADR-0007 One configuration file per site]]). The engine
reads that file itself (`engine/src/lib/site.ts`) and names every option that is unknown or wrong.
`SITE_BASEURL` still replaces the address for a preview build. The configurations of the six sites
are written, in `tools/sites/`, and `ICOSAHEDRITE=1 tools/baseline.sh` uses them in place of
`tools/icosahedrite-site.sh` and `tools/site-json.ts`, which are gone; this repository's own site is
configured in `site/`.

`--serve` runs Astro's dev server, which now answers as the built site does
(`engine/src/lib/preview.ts`): folder pages at `a` and `a/`, attachments, `static/`, `favicon.ico`,
and the search index, made when a search first asks for it. The loader watches the vault's folders
(`src/lib/live.ts`), not those a site ignores, and the browser reloads by itself. On Sophia (360
notes): 12 s to start, 2 s from saving a note to seeing it, 9–12 s after a file has come or gone or
the configuration has changed, because every note is rendered again.

Result: all six configurations give exactly the options `tools/site-json.ts` read from the sites'
Quartz files. The six sites built through the new `site.sh` are those of A8 file by file, but for one
constant of the graph changed after A8's comparison and the date of Lenticulum.jl's bibliography,
which its build writes anew; so A8's comparison with Quartz holds. Sophia without a `site.config.ts`
is built by Quartz as before. Cost: nothing on a page. Tests: `engine/test/vault.test.ts` (3 more),
`tools/tools.test.ts` (one per configuration). Not checked: macOS; `--serve` of the two sites that
stage their notes, where, as with Quartz, a change shows only after a new start. Known: a page asked
for while the dev server restarts after a change of the configuration may hang; reload it.

A8: client features. `engine/src/client/page.ts` is the script of every page (theme, reader mode,
shortcuts, the current headings in the contents) and loads the others on first use: `search.ts`
(this site's Pagefind index, then those of `searchSites`; `#tag words`; the page of a result beside
it), `graph.ts` (`static/graph.json` drawn on a canvas with `d3-force`: a note's neighbours in a
panel, the whole site in a window) and `preview.ts` (the page of a link). Copy buttons, tabs and
the window that enlarges a diagram have scripts on the pages that use them. Mermaid diagrams are
drawn by the build (`src/lib/transformers/mermaid.ts`, Mermaid 13), callouts that fold are
`<details>`, and speculation rules fetch the page a mouse rests on, in place of the client router
the row had planned ([[Q-ADR-0006 Client features without a router]]). New site option
`searchSites`. Cost: 3.2 KB of script on a median note (Quartz: 214 KB), the median page with its
scripts and styles 14–25 KB on the five project sites; the search loads 18 KB when opened, the
graph 25–30 KB. Result: [[Client Features 2026-12-22]]. Tests: `engine/test/graph.test.ts` (3), one
more each in `markdown.test.ts` and `shell.test.ts`. Not checked: Firefox, Safari, screen readers,
touch on the graph.

C16: fast navigation, with A8: speculation rules by default. Astro's view transitions are left out
([[Q-ADR-0006 Client features without a router]]).

## 2026-12-21

A7: layout and components. `engine/src/layouts/Page.astro` is the shell of every page, the parts
are in `engine/src/components/`, and what they show (folder tree, breadcrumbs, backlinks, explorer,
recent notes) is computed apart from them in `src/lib/tree.ts` and `src/lib/shell.ts`, once per
build. The look is that of `quartz/styles/`, written anew in plain CSS: one stylesheet for every
page (6 KB gzipped) and one each for code, callouts, tabs, diagrams, formulas and listings, linked
only where `data.features` names them. The page has the explorer open down to itself and fetches the
rest when a folder is opened; folding, the phone's menu and the theme by the system's setting need
no script; fonts and KaTeX's stylesheet are the site's own, KaTeX's now of the version that renders
([[Q-ADR-0005 The page shell without scripts]]). Listings have dates, bylines and counts,
dates are in UTC, and a translation has Chinese words around it. New site options `footerLinks`,
`comments`, `commentsEnabled`, `icon`, `wordmark`, `wordmarkStyle`, `wordmarkHref`, `peoplePages`,
`folderOrder` (for `explorer.sortFn`) and `recentNotes` (for `right`); `tools/site-json.ts` takes
them from a site's `quartz.layout.ts`. Cost: 1.3 KB of script on a note (Quartz: 214 KB and the
content index), static bytes of a median note 11–21 KB (Quartz: 236–239 KB). Result:
[[Page Shell 2026-12-21]]. Tests: `engine/test/shell.test.ts` (8), one more each in
`engine/test/listing.test.ts` and `tools/tools.test.ts`. Not checked: Firefox, Safari, screen
readers, a live comment thread.

A6: feeds, files and indexes. `engine/src/lib/feeds.ts` computes `sitemap.xml`, `index.xml` (RSS,
the ten newest notes) and `static/contentIndex.json` from the notes' data (written by
`src/pages/[feed].xml.ts` and `src/pages/static/contentIndex.json.ts`); `src/lib/files.ts`, run
when the build is done (`src/integration.ts`), copies the vault's attachments to their slugs, the
engine's `static/` with the site's over it, and writes `favicon.ico`, `CNAME` and the search index.
The index is Pagefind's (1.6, MIT), made from the notes' text and not from the pages, whose
formulas and diagrams are glyphs: LaTeX is found as written, `\otimes` by `otimes`. It has the title
and the filter `tag`; Pagefind's own interface is not published. Other sites' indexes merge in the
browser (`mergeIndex`); the interface and `searchSites` are A8's. `static/contentIndex.json` stays
in Quartz's format, loaded by no page of the engine, because the search of the sites still on
Quartz fetches it from every other site; A13 drops it. New site options `rss`, `cname`, `static`
and `defaultDateType`, which the listings of A5 now follow, passed on with `locale` by
`tools/site-json.ts`; pages link the feed. `tools/parity.ts compare` also compares files that are
not pages, listings and where redirects lead. Result: [[Feeds and Search 2026-12-21]]: nothing
missing and nothing newly broken on the six sites, the content index the same note by note, a first
search 129–164 KB. Cost: nothing before a search. Tests: `engine/test/feeds.test.ts` (7), one more
each in `engine/test/listing.test.ts` and `tools/tools.test.ts`. Not checked: the ranking against
Quartz's search, the live GitHub Pages.

## 2026-12-18

A5: list pages and redirects. `engine/src/lib/listing.ts` computes, from the notes' data alone
(tested without Astro, `engine/test/listing.test.ts`), the folder pages (every folder with notes,
with or without `index.md`; a folder's own note, or a note `X.md` beside `X/`, above the listing;
notes and subfolders, folders first, then by modified date, as Quartz's `PageList`), the tag pages
(`tags/<tag>`, nested tags giving their prefixes, a vault note `tags/<tag>.md` above the listing;
`tags/index` with up to ten notes per tag) and the alias redirects (meta refresh and canonical
link, as `quartz/plugins/emitters/aliases.ts`; a relative alias resolved from the note's parent as
Quartz does; skipped with a warning only when its output file is another page's).
`engine/src/pages/[...slug].astro` renders them through the stand-in route; `404.astro` writes
`404.html` with Quartz's English strings. Translations are left out of every listing. Links are
root-relative, so a folder page's links work from `X` and `X/`
([[QP-002 Folder pages beside a same-named note break their links]] solved in the engine).
Measured in [[List Pages 2026-12-18]]: no URL missing on the six sites, 87 links fixed, newly
broken only mathstruct.org's `/index.xml` (A6).

Written by Codex (gpt-6.2-sol) from a brief; reviewed by Claude Opus headless (not the author).
Review triage: (1) an alias named like a folder was skipped as colliding with the folder page:
right, Quartz writes `X.html` beside `X/index.html`; fixed, and Codex's own test that expected the
skip corrected. (2) an alias `a/index` beside a note `a` was skipped: right, same cause, fixed.
(3) an alias at the path of a note that is never emitted (`tags/<unused>`) was skipped: right,
fixed (only emitted pages claim a path). (4) a relative alias on the root `index` was rejected:
right, fixed. Each with a test written first that failed. (5) a vault note `404.md` is not built:
a choice, Quartz's result there is a race between two emitters; left, noted in Status. (6) listing
order ignores `defaultDateType`: right, the engine has no such site option yet; open for A9.
(7) listing titles and the 404's strings are English only (Quartz's i18n): right; open for A7.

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
