#design

> **Status: draft (2026-12-22, Claude).** Related: [[Q-ADR-0008 Pass 1 renders, pass 2 fills in]], [[Q-SPEC-001 What a Site Relies On]], [[Backlog C Site Improvements]] (C22). Code: `engine/src/loader.ts`, `engine/src/lib/siteIndex.ts`, `engine/src/lib/pages.ts`.

> Sources: original to this repository; Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture
> Specification (v2)*, its "two-pass build").

## Scope

How a build knows every note before it writes any page, and where a feature that needs this puts its
part. The formats of what is not built yet (cards, theorems, citations, symbols) are fixed by the rows
that build them.

## The contract

### §1 The passes

1. **Pass 1** renders each note from its own text, the site's options and the names of all files. It
   reads nothing of another note's content, so a note that has not changed is not rendered again by the
   dev server.
2. **The index** is made from the results of pass 1, once all are there. Nothing changes it afterwards.
3. **Pass 2** makes each page from the note as pass 1 left it, the index, and the notes it embeds. It does
   not change what pass 1 made, since other pages embed it.
4. The page shell (backlinks) and the graph read the index too. They do not resolve links themselves.

### §2 What the index holds today

Pages are named by their full slug (`a/index` for a folder's page).

| field | what | read by |
|---|---|---|
| `redirects` | the page each redirect page (an alias) leads to | pass 2 |
| `links` | what each note links to, pages and files, published or not, each once, aliases resolved | graph |
| `backlinks` | the notes that link to a page, by title, translations left out; with each, the words around its link, as HTML (C6) | shell |
| `targets` | each note's title, blocks by id, and theorems, proofs and the like by id (kind, number, name) (C1, C2) | pass 2 (links to blocks), `backlinks` |
| `edges` | the typed edges of each note and card (D1, Q-ADR-0016) | the relations of a page, the graph |
| `cards` | where each card is shown, `cards/<tag>#<id>` | pass 2 (links to cards) |
| `files` | the files that the build publishes | pass 2 (broken links), C13's list of URLs |

### §3 What pass 2 fills in

1. Embeds of notes, by name or alias. The page has the features (styles, scripts) of every note embedded in
   it, at any depth. An id is on the page once: the page's own stay, an embed's gets a number if it is
   taken, with the links to it in the embed. A part of a note brings the footnotes it refers to; a link
   to what is not embedded leads to the note.
2. A link to an alias goes to the note itself, with its anchor. The redirect page stays, for links from
   elsewhere.
3. A link to nothing published becomes marked text. A note reports its own broken links, not those of
   the notes it embeds.

4. A link to a theorem without a text of its own gets the theorem's name ([[Q-ADR-0009 Theorems are callouts with an id]]
   §3). A link to a block that its page does not have is reported.

### §4 How a feature joins

1. A reference to something in another note (a theorem's number, a citation) is left in the tree by pass 1
   as a marked element and filled in by a step of `renderPage`.
2. A field is added to the index with the first feature that reads it, not before.
3. What pass 1 needs from outside the notes (a macro preamble, bibliography files) is read before it, and a
   change to it renders all notes again.

| row | the field it adds |
|---|---|
| C4 | bibliography entries by key |
| C7 | related notes by score |
| C19 | the fragments its popovers show |
| D1 | cards by id, typed edges |
| E1 | symbols by qualified name |

## Checked by

`engine/test/transclude.test.ts`: §3.1. `engine/test/theorems.test.ts`: §3.4.


`engine/test/siteIndex.test.ts`: §2 (`redirects`, `links`, `backlinks`), §3. `engine/test/brokenLinks.test.ts`: `files`. Two
builds compared by `tools/parity.ts compare`. §1.3 and §4 are kept by review: the types are read-only,
but nothing stops a step from changing a note's tree in place.

## Open

- Whether an embedded section brings only the features it uses. Today it brings those of its whole note.
