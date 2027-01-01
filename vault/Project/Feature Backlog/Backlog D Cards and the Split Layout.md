#overview

> Section D of the [[Feature Backlog]]: cards, a second kind of entity addressed by a stable id
> with typed edges between them, and a two-pane layout whose right pane shows the cards related to
> the article. Turns the vault's untyped link graph into a typed one. Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*,
> section D; row ids follow it, D7 is its comparison route); [[Q-ADR-0002 Static, small and not bound to Obsidian]].
> Daniel, 2027-01-01 (the two reviews and integration with Moonkale).
> [Moonkale PR #193](https://github.com/MathStruct/Moonkale/pull/193), WP-86 to WP-97.
> Code: `engine/src/lib/path.ts` (`transformLink`), `edges.ts`, `formalizations.ts` and `graph.ts` in the same folder.

## The design the rows implement

Three kinds of entity share one graph built in pass 1 ([[Q-SPEC-002 The Two Passes and the Index]]):
**pages** (addressed by location, Markdown), **cards** (addressed by a UUID, `.card` files),
**symbols** (addressed by fully qualified name, [[Backlog E Code and Markdown]]).

A card is YAML frontmatter and a Markdown body; edges stay in the frontmatter, so no prose or code
fence is mistaken for one:

```markdown
---
id: 3f9a1c2e-7b4d-4e9a-8c1f-2a3b4c5d6e7f
title: Functor preserves composition
tags: [category-theory, functor]
page: false
edges:
  - to: 8c1d4e5f-1a2b-4c3d-9e8f-7a6b5c4d3e2f # monad
    type: generalizes
    note: "preserves even more structure"
  - to: a02b9c8d-3e4f-4a5b-8c7d-6e5f4a3b2c1d # natural-transformation
    type: contrasts
---
A functor $F : \mathcal{C} \to \mathcal{D}$ preserves identities and composition.
```

- Cards get identity, pages get location: a card can be renamed or moved without breaking a
  reference.
- A formatter turns `to: "[[monad]]"` into the UUID with the title as a trailing comment, so diffs
  stay readable.
- Pages may declare `edges:` too, so the typed graph is useful before any note becomes a card.
- Cards are not pages by default (no feed or search fragmentation): `cards/<tag>` index pages list
  them, Pagefind indexes them under their id; `page: true` promotes a card to a page.
- Incoming edges are grouped by type ("referenced by 3 cards as an example of").
- The split frame is CSS (two columns, order by `layout: side-right`), printable without JS; one
  draggable divider (~30 lines, desktop only) sets `flex-basis` and stores one ratio per path in
  `localStorage`. Tabs and other pages beside the text are D6 ([[Q-ADR-0025 Pages beside the page]]), without a library;
  tear-out windows and docking are left out.
- Open configuration: the default right pane per site (per page overridable), the default ratio,
  independently scrolling panes.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| D8 | Let a typed edge name a statement within a page. Carry its id through both passes, backlinks and moves | proposed | — | high | links on the pages concerned | C1 gives a theorem an anchor, but D1 drops the fragment. Two results on one page may have different prerequisites |
| D9 | Let a collection supply a kind of its own and check its relations once in the index | proposed | D8 | high | none | a dataset or a musical work should need no change to the page shell |
| D10 | Publish the index as data with stable ids, kinds, locations and outgoing edges in both their written and resolved form | proposed | D8 | high | separate files, none on a visit | Moonkale and other readers need the relation key and its note even when the site changes language |
| D11 | Resolve links between sites against a small copy of each site's published names at a known revision | proposed | D10 | high | ordinary links only | a theorem in one vault can lead to its proof in another even when the build is offline |
| D12 | Select, order and group entries from the index at build time. Write a list or table where the author asks for it | proposed | D8 | high | the rows shown, no script | keep a list of open problems or a table of implementations by language up to date |
| D13 | Suggest a reading order from prerequisites, with a choice of where to stop and a report of cycles | proposed | D12 | medium | links where requested | C8 gives the author's order and F9 orders reviews. A reader starting at one theorem may need a different route |
| D14 | Show one relation at a time as a hierarchy, a proof or dependency diagram, or a table of evidence | proposed | D12 | medium | HTML or SVG on the chosen page | follow one proof or compare generalizations without opening the whole graph |
| D15 | Offer a corpus of selected notes and statements as JSON Lines with text, math source, edges, revision and licence | proposed | D10 | low | one download apart from the pages | make a reproducible dataset for training or evaluation without scraping HTML |
| D16 | Report what needs review when a statement changes and record which revision a reviewer checked | proposed | D8 | high | none | a correction can leave a proof, translation, example or flashcard out of date while every link still works |
| D17 | Keep a short history of a result by id, with links to the old wording and the revisions that used it | proposed | D8 | medium | a link and a separate history page | show when an assumption fell away or a conjecture was settled, even across a move |
| D18 | Check the publisher and Moonkale against the same examples and hand-written answers (WP-86) | proposed | — | high | none, tests only | two programs can agree on the wrong target |
| D19 | Resolve each reference once for a published project and carry the answer through links, diagnostics, typed edges and backlinks (WP-87) | proposed | D18 | high | build time only, ordinary links as before | a link followed in the editor should reach the same object on the site |

## Agreeing with Moonkale

**D18.** Start with [WP-86's Lenticulum example](https://github.com/MathStruct/Moonkale/blob/497c16c0566a35c798325028ec9673dc7cee1ec4/markdown/Backlog/Backlog%20Website%20and%20Reviews.md).
Use one versioned set of inputs and expected answers. Moonkale supplies the comparison command.
Icosahedrite supplies a test command that reads the same directory and reports what its build
actually resolved. Pin the fixture revision in both repositories. Each suite must also run
offline on its own. No checkout of a moving branch and no test data shipped to readers.

1. Put two statements on one page. Give one a formalization row for Lean's
   `hasFDerivAt_loss` with its extra assumption. Include a Julia implementation, an alias,
   a link back, a link within the page, duplicate page names and a missing fragment.
2. Compare each occurrence by source path and span before merging repeated edges. Check the
   written reference, relation, outcome, target id and fragment or candidate ids. Check the
   emitted URL and reverse link against that answer. Ignore translated labels, array positions
   and drawing order. Keep the two statements distinct even when their page is the same.
3. Run each implementation against the expected answers. Deliberately change a target and
   require a failure naming the file, span, expected and actual answers. List unsupported
   cases explicitly. Promote each to a required test with D19, D8 or E15 as it lands.

**D19.** From `Algebra/Theorem.md`, try the short name `Definition` with both
`Definition.md` and `Algebra/Definition.md` present. Today `transformLink` falls back to a
path from the vault root for a non-unique name. Moonkale's editor prefers the same directory
and its index prefers the shortest path. Record this disagreement before changing any rule.

For the shared subset, propose the following cases for review against
[[Q-SPEC-001 What a Site Relies On]] §3 and §4.5–6. Keep existing sites' resolution until a change is
agreed and tested. Moonkale's ordinary folders can keep their own conventions.

- An explicit path or site qualifier constrains the search. A unique short name resolves.
  In the duplicate example report both candidates and offer a qualified spelling. Never
  silently substitute a different site, page or declaration when an explicit target fails.
- An alias changes the label only. Resolve a fragment on the selected page, including the
  current page. Distinguish a missing page, a missing anchor and a duplicate id. A page
  match alone cannot establish a statement link. Keep the existing missing-anchor warning and page link.
- Distinguish a confirmed target, a heuristic suggestion, ambiguity, a missing target and a
  stale external revision. Report the source span and the available choices. Only a confirmed
  target supplies a definite reverse edge. Test that a rename only changes references to it.

WP-88 owns editor latency. For the publisher, reuse the build index and compare build time
and peak memory on the same 100,000-file fixture with 100 references, including one beyond
the current 20,000-file lookup limit. These are proposed test sizes. Check that the ordinary page
gains no requests or scripts and that the browser never needs the full resolution index.

## How the remaining work fits together

| Moonkale | Icosahedrite | check on the shared example |
|---|---|---|
| WP-89, WP-90 | D8, D9, D10, E15 | Moving a statement preserves its id. Changing assumptions changes its revision. Keep location and content separate from identity. Compare typed edges, card ids, code targets and both directions of the formalization row. |
| WP-25, WP-91 | D10, D11 | Pin the public manifest by site and revision. With two offline snapshots follow a Wiki link to a Lenticulum proof. A stale snapshot identifies the site and revision even if a local namesake exists. |
| WP-92, WP-93, WP-94 | E18, D16, D17, E20 | Distinguish a narrower proof, missing evidence and a failed test. Change an assumption and compare which dependants need review. A move alone leaves evidence current. |
| WP-95 | C34 | The same letter in two sections leads to the right definition in each. |
| WP-96 | E19 | Publish selected successful and failed runs. Identify missing metadata and exclude private paths and secrets. Keep large artifacts separate. |
| WP-97 | E17, E18 | The publisher records Lean output and its inputs. Changing imports or toolchain makes it stale in both views. Reading a page or opening the vault never runs Lean. |

## From a statement to its uses

D8 extends C1, D1 and E4. Try two theorems in one note, each with its own proof and one shared
definition. A link to either theorem must reach just that theorem from both directions. Keep
page links valid. Check duplicate ids, missing fragments and a move between files. Decide how
an id survives the move before promising it to another site.

D9 would let a site name source and target kinds, an inverse, symmetry and where transitivity
holds. Keep a direct assertion distinct from an inferred one. Unknown types in old notes must
still read as before. Let collections contribute entries to pass 1 without knowing the layout.
Try a collection outside mathematics. Keep the index usable without Astro, a server or a database.

D10 keeps the compact, localized `static/graph.json` for drawing. A separate export could give
Moonkale, Sophia and the learning app the same ids and direct neighbours. For D11 exchange only
the public names, kinds, titles and addresses needed for links. Pin the manifest and report a
missing or stale target. Try two sites that link to one another without either build fetching
the other live. D15 needs an explicit choice of redistributable material. Leave drafts and
unlicensed inclusions out.

## What to derive at build time

D12 could list theorems with no proof or put theory, Lean, Julia, Rust and tests in columns.
Distinguish no entry from a failed test. Limit the rows or split long tables across pages.
For D13 walk only the prerequisites of the starting point, count a shared one once and show a
cycle to the author. Storing all reachable pairs can take quadratic space even for a chain.
D14 can use the same selection for an implementation map or a timeline with dates from D17.

D16 could compare hashes of the statement and its assumptions with those last reviewed along
each dependency. Show the path to the change, distinguish direct from indirect uses and stop
at cycles. A change asks for review, it does not disprove anything. D17 could start with
author-written changes linked to commits. Keep old texts off the current page.
