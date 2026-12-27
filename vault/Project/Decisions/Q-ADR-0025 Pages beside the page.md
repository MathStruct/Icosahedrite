#design

> **Status: accepted (2026-12-27, Daniel; proposed by Claude, built for D6).** Related: [[Backlog D Cards and the Split Layout]], [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-ADR-0006 Client features without a router]].

> Sources: Daniel, 2026-12-27 ("simple tabs and a possible split in the middle is completely sufficient"); `engine/src/client/beside.ts`, `panes.ts`.

## Context

A reader wants a second, related article open, or the context of a document, or every theorem and definition that matters for what they read. Split pages (D4, D5) show only what an author gave typed edges, and a preview goes when the mouse does.

## Options

1. A docking library (Dockview, Golden Layout): 30–50 KB, windows that go anywhere.
2. The right column gets tabs and can be made wider; pages are fetched as previews are.
3. A frame (`iframe`) with the whole page.

## Decision

Option 2, as the option `panes`, off by default and on in the preset of the MathStruct sites:

- The right column is the pane. Its tabs are *This page* (what the column has otherwise), *Statements*, and the pages opened. While it is open it takes half of the width beside the explorer.
- A page is opened by Alt and a click (or Alt and Enter) on a link, or by a button in the link's preview. A link in the pane leads on in the pane, in a tab of its own; the title of a page there opens it as the page that is read.
- *Statements* are the page's own theorems, definitions and cards and those of the pages it links to: the ones it links to by their id, or all of a page that it links to as a whole. Those that the text in view links to are marked. `static/statements.json` lists the pages that have any, so that no others are fetched.
- The tabs stay while one goes from page to page, until the browser's tab is closed; the widths are kept in the browser.
- Only from 1200px of width: below it, there is no room for two columns of text.

## Consequences

- No library. A page loads a little more script; the pane's own is loaded when it is first open.
- Alt and a click downloads a link in some browsers; here it does so no longer for links to pages of the site. Some Linux desktops take Alt and the mouse for moving windows: there the button in the preview remains.
- The pane is always on the right. Left and right change places by opening the pane's page by its title.
- A page in the pane is a copy of its text: program cards do not run there, and the copy buttons of its code, its comments and table of contents are missing.
- *Statements* knows links, not meaning: a theorem that the text uses without a link is not there.
