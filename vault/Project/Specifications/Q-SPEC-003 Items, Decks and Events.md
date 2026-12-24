#design

> **Status: accepted (2026-12-23, Daniel; written by Claude).** Related: [[Q-ADR-0011 Learning data is a list of events]], [[Q-ADR-0012 The learning app stands apart from the websites]], [[Q-ADR-0013 Flashcards are callouts and decks are lists]], [[Backlog F Flashcards]] (F2, F4, F10). §8 was added with F5 and accepted on 2026-12-24; §9 was added with F9 and accepted the same day. Code: `engine/src/lib/transformers/items.ts` (§1, §2), `engine/src/lib/items.ts` (§3–§5, §9); `engine/src/card.ts`, `engine/src/lib/programs.ts` (§8); `src/core/` in `MathStruct/Learning` (§6, §7).

> Sources: the three decisions above; the CT-ML Wiki as built on 2026-12-23; `ts-fsrs` 6.0.1 and the crate `fsrs` 7.0.0, run side by side.

## Scope

What three programs have to agree on: the engine, which writes items and decks; the learning app; and Moonkale, which reviews them too. Fixed here: ids (§1), what becomes an item (§2),
the files a site publishes (§3, §4), the deck files in a vault (§5), the events (§6), and how dates follow from them (§7).

Left to each program: how a review looks, the order of a session, statistics, and which sites are offered.

## The contract

### §1 Ids

1. An item's id is its address without `https://`:

   ```
   mathstruct.org/CategoryTheory-ML-Wiki/Exercises/7S-Chapter-1-Exercises#solution-11
   ```

   That is the site's `baseUrl`, the page's slug, `#`, and the block id as the note has it. `https://` before it is a link to the item.
2. The site is the `baseUrl` of its configuration, also in a preview build that is served elsewhere.
3. A gap of a card is an item of its own for the learner: `~` and its number, `…#card-adj~2`. Gaps are counted from 1 in the order of the text, those in formulas included.
   Block ids have no `~`.
4. A deck's id is `<site>/decks/<name>`.
5. Ids are compared as they are written, upper and lower case included.

### §2 What becomes an item

| kind | from | front | back | `ask` |
|---|---|---|---|---|
| `flashcard` | `[!flashcard]` with a title | the title | the text | `recall` |
| `flashcard` | `[!flashcard]` without one | the text with its gaps | none | `fill` |
| `exercise` | `[!exercise]` with a `[!solution]` in it or after it | the exercise | the solution | `solve` |
| `exercise` | a heading, its text, a `[!solution]` | what stands between the heading and the solution; the heading if that is nothing | the solution | `solve` |
| `theorem` | `[!theorem]`, `lemma`, `proposition`, `corollary` with a `[!proof]` | the statement | the proof | `prove` |
| `theorem` | the same without a proof, with a name | the name | the statement | `state` |
| `definition` | `[!definition]` with a name | the name | the definition | `state` |

1. Flashcards are always items. The other kinds are items in a note whose frontmatter lists them: `items: [exercise, theorem, definition]`.
2. "After it" means before the next heading and before the next callout of the kinds in the table. Several proofs or solutions there are one back, in their order.
3. The id is that of the callout. An exercise whose own callout has none, or that is a heading, has the id of its (first) solution.
4. A `[!hint]` in the item, or between its front and back, is one of its hints and part of neither.
5. `hidden`, whether *don't know, keep it hidden* is offered: true for `solve` and `prove`, else false. `hidden: true` or `false` in the note's frontmatter decides for all its items.
6. An item belongs to the note it is written in. Where that note is embedded it is not an item again.
7. Left out: translations (`Note.zh.md`), notes that are not published, conjectures, examples and remarks.
8. The build lists what the note asks for and cannot be an item: no id, no solution, no name where one is needed.

### §3 `static/items.json`, the list

```json
{
  "format": 1,
  "site": "mathstruct.org/CategoryTheory-ML-Wiki",
  "title": "CT-ML Wiki",
  "styles": {
    "katex": ["https://mathstruct.org/CategoryTheory-ML-Wiki/static/build/katex.min.kwMlWCIm.css"]
  },
  "moved": { "Solutions/Old-Page": "Exercises/New-Page" },
  "pages": [
    {
      "page": "Exercises/7S-Chapter-1-Exercises",
      "title": "7S Chapter 1 Exercises",
      "hash": "9f3ac1d2b4e5f607",
      "bytes": 151234,
      "items": [{ "id": "solution-11", "kind": "exercise", "title": "Exercise 1.1" }]
    }
  ]
}
```

1. A site without items publishes neither this nor the files of §4 and §5. No page of the site loads them.
2. `styles`: for each feature an item may need (§4), its stylesheets, whose fonts are named relative to them.
3. `moved`: the old slugs (`aliases`) of the pages listed. A program that has events under an old slug reads them as the new one's; the events stay as they are.
4. `hash`: the first 16 hexadecimal digits of the SHA-256 of the page's file (§4). A file is loaded again only if it changed.
5. Pages are in the order of their slugs, items in that of the text. The same vault gives the same bytes: no time of the build is in it.

### §4 `static/items/<page>.json`, the items of a page

```json
{
  "format": 1,
  "page": "Exercises/7S-Chapter-1-Exercises",
  "title": "7S Chapter 1 Exercises",
  "lang": "en",
  "items": [
    {
      "id": "solution-11",
      "kind": "exercise",
      "ask": "solve",
      "title": "Exercise 1.1",
      "front": "<p>A function …</p>",
      "back": "<ul>…</ul>",
      "hints": [],
      "gaps": 0,
      "hidden": true,
      "hash": "41c09be2d7730a5f",
      "needs": ["katex"],
      "files": [],
      "offline": true
    }
  ]
}
```

1. It is loaded as `<page>.json?v=<hash>`, so that a cache does not answer with an old one. If its hash is not that of the list, the list is loaded again.
2. `title`: as text, what the item is called in a list. A flashcard's is its front, or its text with `…` for the gaps, shortened to 80 characters.
3. `front`, `back`, `hints`: HTML as on the page, with every address in full (`https://…`), since it is shown on another host. No scripts, no event handlers. Block and heading ids are left out; the ids a drawing needs within itself are kept.
4. A gap is an element with `data-gap="<number>"`; `gaps` is how many there are. In a formula, KaTeX puts it there (`\htmlData`). A program hides the gap it asks for and shows the others.
5. `hash`: the first 16 hexadecimal digits of the SHA-256 of the item's **text**: front, back and hints with formulas as written, images by address, white space reduced to one space; the parts, and pieces of one part, on lines of their own. It changes when the writer
   changes something, not when the engine renders it differently.
6. `needs`: the features whose styles it needs, by the names in `styles`. `files`: images and the like, in full. `offline`: false if it needs something from a host other than the site's, such as a video.
7. **A program that shows an item does not trust it**: it takes out scripts, handlers and frames itself, and allows none by its content security policy.

### §5 Decks

In the vault, `decks/<name>.yaml`:

```yaml
title: Adjunctions
description: From Galois connections to the adjoint functor theorem.
items:
  - Adjunction#^card-functor
  - 7S Chapter 1 Exercises#^solution-11
  - 7S Chapter 2 Exercises
  - https://mathstruct.org/Lenticulum.jl/Some-Note#thm-x
```

1. `title` and `items` are required. An entry is written as a link is, without brackets: a note and `#^id`; a note alone, for all its items; or a full address, with or without `#id`, for another site's.
   A gap is not named: a card is in a deck with all its gaps.
2. An entry of the site that leads to no item is listed by the build. One of another site is not checked.
3. The names are lower-case letters, digits and `-`. The files are not published as they are.

Published, `static/decks.json`:

```json
{
  "format": 1,
  "decks": [
    {
      "id": "mathstruct.org/CategoryTheory-ML-Wiki/decks/adjunctions",
      "title": "Adjunctions",
      "description": "From Galois connections to the adjoint functor theorem.",
      "items": ["mathstruct.org/CategoryTheory-ML-Wiki/Adjunction#card-functor", "mathstruct.org/Lenticulum.jl/Some-Note"]
    }
  ]
}
```

4. Entries are ids (§1). One without `#` is a page of another site, for all its items; the site's own pages are written out item by item. An item twice in a deck counts where it is first.
5. `static/anki/<name>.txt` has the site's own items of a deck for Anki. It is made for Anki's import and not a source for other programs.

### §6 Events

The history is a list of events. As a file: UTF-8, one JSON object a line, the first line a header; the name ends in `.events.jsonl`.

```json
{"format":"mathstruct-events","version":1}
{"id":"0b9f7a52-6f0e-4d0b-9f1c-0f3c1b7d2a11","type":"answer","at":"2026-12-23T16:04:11.123+01:00","device":"k3v9","item":"mathstruct.org/CategoryTheory-ML-Wiki/Exercises/7S-Chapter-1-Exercises#solution-11","hash":"41c09be2d7730a5f","answer":"good","revealed":true,"hints":0,"ms":48210}
{"id":"7d1c…","type":"undo","at":"2026-12-23T16:04:15.000+01:00","device":"k3v9","event":"0b9f7a52-6f0e-4d0b-9f1c-0f3c1b7d2a11"}
```

1. Every event has `id` (a random UUID), `type`, `at` (the learner's time with its offset from UTC, to the millisecond) and `device` (a random word made by each installation, which names nothing).
2. `answer` also has:

   | field | what |
   |---|---|
   | `item` | the id, with `~n` for a gap |
   | `hash` | the item's, as the learner saw it |
   | `answer` | `again`, `hard`, `good`, `easy`; `unknown` (*don't know, show me*); `unknown-hidden` (*don't know, keep it hidden*); `not-now` |
   | `revealed` | whether the back was shown |
   | `hints` | how many hints were opened |
   | `ms` | milliseconds from the front to the answer, while the program was in view |
   | `seed` | for a program card only |

3. `again`, `hard`, `good`, `easy` and `unknown` have `revealed: true`, the other two `false`.
4. `undo` names an answer, which then counts for nothing. An undo is not undone; one answers again.
5. Events are never changed or removed one by one. Two histories are united by `id`. If two events have the same id and differ, the one already there stays, and the program says so.
6. The order is that of the moment in `at`, then of `id`. The order of lines means nothing.
7. A program keeps and exports the types and fields it does not know, and computes without them. New ones may be added in version 1; a changed meaning is version 2.
8. Nothing else about the learner is in it. The offset tells the time zone, no more of the place; without it, "the same day" could not be decided on another device.
9. How a program keeps the history is its own affair; what they share is the file. The app uses IndexedDB, the events under their `id`. For Moonkale, in SQLite:

   ```sql
   create table event (
     id text primary key, type text not null, at text not null,
     ms_utc integer not null,          -- `at` as milliseconds since 1970
     device text not null, item text, answer text,
     json text not null                -- the whole event, as in the file
   ) strict;
   create index event_item on event (item, ms_utc, id);
   ```

   What is computed goes to tables of each program's own.

### §7 Dates

1. **Grades.** `again`, `hard`, `good` and `easy` are 1 to 4; `unknown` is 1. `unknown-hidden` and `not-now` are no grades.
2. **Days.** An event is on the calendar day of its own `at`; the day begins at 4 in the morning. Elapsed time is a number of such days.
3. For each item, only the **first grade of a day** goes to the scheduler. Later ones on that day are practice: recorded, and in the statistics. A day that is not after that of the last grade, as after a flight to the west, counts as the same day.
4. **The scheduler** is FSRS-6 with its 21 default parameters, a desired retention of 0.9, without learning steps and without random spread. From its stability $S$ in days the interval is

   $$I = \min(3650, \max(1, \operatorname{round}(S)))$$

   and the item is due $I$ days after the day of the grade. At a retention of 0.9 the stability is the interval by definition. The interval that a library offers is not used: `ts-fsrs` spaces the four grades apart, and differs.
5. **Open items.** After an `unknown-hidden` the item is open. It returns after 1 day, and after each further one in a row after 2, 4, 8, 16 and then every 30 days. Several on one day count once. A grade ends this, also one that is practice; the scheduler then sees the time since the last grade.
6. **`not-now`** changes no date. The item goes to the end of the day's queue.
7. If the `hash` of the last grade is not the item's today, the item was changed: the program says so when it asks, and the dates stand.
8. Two programs may still be a day apart where the stability lies on the edge of rounding (1 in 36,000, below). No event is lost by it.
9. What is computed is stored with `scheduler: "fsrs-6/default/0.9"`. With other parameters the name is another one, and everything is computed again from the events. A program may as well store nothing and compute at each start.

### §8 Program cards

1. A flashcard with a title and a fenced block is a card that runs:

   ````markdown
   > [!flashcard] Put the arrows together to the one asked for.
   > ```program compose-arrows
   > length: 3
   > ```

   ^card-compose
   ````

   After `program` stands the name of a module, `site/flashcards/<name>.ts` or `.js`, of lower-case letters, digits and `-`; in the block its parameters, as YAML. The build reports a module that is not there and leaves the block as it is.
2. It is an item of the kind `program` with `ask: play`. `front` is the title and what else the card says, `back` is empty, and it has a further field:

   ```json
   "program": { "module": "https://mathstruct.org/Icosahedrite/static/programs/compose-arrows.5bfdbbea.js", "parameters": { "length": 3 } }
   ```

   The module is also in `files`. The item's `hash` is of its texts, the module's name and the parameters, not of the module's code.
3. **A program that does not know an item's `ask` leaves the item out.** This holds for kinds to come as well.
4. The module is one ES module without imports. Its default export is a function `(element, context)`:

   | in `context` | what |
   |---|---|
   | `seed` | a whole number from 0 to 2³² − 1; the same seed and parameters ask the same question |
   | `random()` | the numbers that follow from the seed by mulberry32 (`randomFrom` in `engine/src/card.ts`): 42 gives 0.601104, 0.448291, 0.852466, … |
   | `parameters` | the note's |
   | `lang` | the note's language, e.g. `en` |
   | `answer(grade)` | `again`, `hard`, `good` or `easy`, as in §6; only the first call counts |

   `element` is empty and in the page. The function may return another, which is called before the element is removed. After its answer the card stays, and shows what was right.
5. The event has the `seed`, and `revealed: true`, since the card has shown the answer.
6. On the site's page the module is loaded when the card is opened, and a button asks the next question. Nothing is recorded there.
7. **Elsewhere the module is code of a website**: a program runs it only in a frame of its own without access to the program's data (`sandbox="allow-scripts"`), without the network as far as the browser allows, started by the learner, and takes nothing from it but one grade and a height. How the app does it, and what browsers let out, is in [[Q-ADR-0018 Program cards run in a frame made by the app]].
8. A card must not lead to an address in its frame, `#…` included: in Chromium that ends the card there. Its element has the width of the screen, and is as high as the card makes it.

### §9 What a page requires

1. A note says what it requires by an edge ([[Q-ADR-0016 Cards have ids and typed edges]]):

   ```yaml
   edges:
     - { to: "[[Functor]]", type: requires }
   ```

   It holds for all items of the note. Links in the text are not taken for requirements.
2. `static/items.json` then has a further field, by page, with the pages in the order they are written:

   ```json
   "requires": {
     "Exercises/Adjunctions": [{ "page": "Functor", "title": "Functor" }],
     "Functor": [{ "page": "Category", "title": "Category" }]
   }
   ```

   It has the pages with items and all that these require, step by step, also pages without items, since the way may lead through one. A card of the site is named by the page that lists it, `cards/<tag>#<id>`. Without requirements the field is left out.
3. Requirements are within a site. They may form a circle; a program must not follow it for ever.
4. What a program makes of them is its own affair, but it never keeps an item from a learner for them, and changes no date (§7).

## Checked by

`engine/test/items.test.ts`: §1–§5; `engine/test/programs.test.ts`: §8. In `MathStruct/Learning`: `test/core.test.ts` for §6 and §7, and
`test/histories.json`, 21 histories with the dates that must follow, computed with the Rust crate. It is the test of §7 for Moonkale too.

Tried for this draft, 2026-12-23:

- **Size.** The wiki's 461 exercises on 30 pages, taken from the built HTML: 5.2 MB as one file, 244 KB compressed, since KaTeX's HTML repeats itself. Hence a file for each page: 2 to 18 KB compressed for the four looked at. The list is about 3 KB compressed.
- **Ids.** All 461 solutions have one, no two alike, and no heading has two solutions.
- **Dates.** 3,000 random histories of 12 answers each, through `ts-fsrs` and the crate `fsrs`: 35,999 of 36,000 intervals
  are the same under §7.4. One, near 18 days, is a day apart: its stability lies on the edge of rounding, and the crate computes with fewer digits. Without the limit of 3,650 days there are five more. The interval
  `ts-fsrs` itself gives is another than the rounded stability in 6,860 cases.
- **Gaps.** KaTeX sets `data-gap` around a term, a relation and a part of a fraction, with the same spacing.
- **An event** takes 285 bytes: 100 answers a day are 10 MB a year, uncompressed.

With F4, the same day: the app's store in Chromium. 10,000 events are 2.7 MB as a file; from IndexedDB they are read in 102 ms and give their dates in 19 ms.

Not tried: Typst for gaps in formulas; the tables in Moonkale; anything on a phone.

## Open

Decided by Daniel on 2026-12-23, as the draft had it: gaps are numbered in order, so new ones go last (§1.3); only the first grade of a day counts for the date (§7.3); the time zone's offset is in every event (§6.8);
translations are not items (§2.7); a day begins at 4 in the morning (§7.2).

The fonts of TikZ drawings are the site's own since 2026-12-24 (A16), so items with one work offline.
