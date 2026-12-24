#design

> **Status: accepted (2026-12-23, Daniel; proposed by Claude).** Related: [[Flashcards and Learning Data]] (the options in full), [[Q-ADR-0009 Theorems are callouts with an id]], [[Q-ADR-0010 Proofs, hints and solutions fold]], [[Q-ADR-0011 Learning data is a list of events]], [[Backlog F Flashcards]] (F1, F2, F5).

> Sources: Daniel, 2026-12-23 (front and back, cloze, cards that are a small game; a deck is "something separate, just a table"; exercises and theorems "when the note asked for it"); the notes of the CT-ML Wiki and Lenticulum.jl, counted by a script on that day; `engine/src/lib/transformers/ofm.ts`.

## Context

The engine should give the learning app something to review: cards written for it, and what the notes have already. What they have:

- **Exercises.** The CT-ML Wiki has 461, each under a heading with its solution after it, and every solution has an id.
- **Theorems.** The wiki has 75 theorems, lemmas, propositions and corollaries as callouts; **59 have no id**, and 25 are followed by a proof before the next heading. Lenticulum.jl has 11, all with an id and a proof.
- `==…==` is shown as a highlight. Outside code, no note of the two uses it. The engine finds it within one piece of text, so `==$a = b$==` would not be found today, nor a gap with `=` in it.

This ADR stands without the other two: a flashcard on a page is of use without an app.

## Options

**How a card is written**

1. A callout, `> [!flashcard]`, as theorems and solutions are.
2. Anki's form: `{{c1::…}}` for gaps. Its closing braces clash with LaTeX's.
3. Files of their own. Good for a deck of vocabulary; apart from the text it belongs to.

**What becomes an item**

1. Every exercise and theorem, unless a note says no.
2. Those of notes that ask for it.

**What a deck is**

1. A note, a folder, a tag or a site.
2. A list of its own that names its items.

## Decision

Callouts; notes ask; a deck is a list of its own.

### §1 Flashcards

```markdown
> [!flashcard] What does a functor preserve?
> Identities and composition.

^card-functor

> [!flashcard]
> A left adjoint preserves ==colimits==, a right adjoint ==limits==.

^card-adjoint-limits
```

1. With a title: the title is the front, the text the back. On the page it folds as a solution does, closed.
2. Without a title: the text has gaps, `==…==`, each asked on its own. On the page it is shown in full, the gaps highlighted. A gap may hold formulas.
3. A gap **within** a formula is written `\cloze{…}`; on the page it is shown as if it were not there.
4. A hint is a `[!hint]` in the card's quote.
5. A flashcard is not a *card* of [[Backlog D Cards and the Split Layout]].

As built (F1, 2026-12-23): the hint of a card with a title is shown below the card, or it could be read only once the back is open. A link without a text of its
own is named by the front, or "Flashcard". A `==` counts only without a space on its inner side, as `**` does, so `a == b` is left alone. In Typst's formulas there is no `\cloze`.

### §2 Items

1. An item is anything that can be tracked. Kinds: `flashcard`, `exercise`, `theorem` (with lemmas, propositions and corollaries), `definition`, `program`.
2. A flashcard is an item because it is written. The others are items if the note's frontmatter says so: `items: [exercise, theorem]`.
3. Front and back: an **exercise** is its text and its solution (its callout, or what stands between its heading and the solution); a **theorem** its statement and the proof
   after it, up to the next statement or heading. A theorem without a proof, and a **definition**, ask for the statement by its name; one without a name is no item.
4. An item's id is `<site>/<page>#<block id>`; an exercise under a heading has its solution's. It is permanent: changing it loses the history. An item without a block id is left out and listed by the build.
5. Exercises and theorems with a proof offer *don't know, keep it hidden* ([[Q-ADR-0011 Learning data is a list of events]] §2). For the other kinds it is off. `hidden: true` or `false` in the frontmatter says otherwise for a note.

### §3 Decks

1. A deck is a file in the site's vault, `decks/<name>.yaml`: a title, a description and the list of its items in order. It may name items of other sites.
2. A name that leads nowhere is listed by the build, as a broken link is.
3. A deck may name a page instead of an item, for all of the page's items. Queries, e.g. by tag, can be added later.
4. A learner's own decks are the app's concern.

### §4 What a site publishes

1. `static/items.json` and `static/decks.json`, or in parts if they are large: the items as HTML, with a hash of their content; the files each needs, with hashes; whether it works offline.
2. A site without items publishes neither. No page loads them.
3. The format is a specification, written with the app's ([[Q-ADR-0011 Learning data is a list of events]]).

### §5 Program cards

1. A module of the site, `site/flashcards/<name>.ts`, named by a card with its parameters. It draws into an element it is given, takes a seed, and reports a grade.
2. The engine bundles it into one file without requests to other hosts. On the page it is loaded when the reader starts it.
3. Not in the first version. How a card names its module is left open until there are two examples.

As built (F5, 2026-12-24): there are two, on [[Program Cards]], and a card names its module in a fenced block, ```` ```program compose-arrows ````, with the parameters in it ([[Q-SPEC-003 Items, Decks and Events]] §8). On the page the module is loaded when the card is opened. The app does not run them yet.

## Consequences

- A page with a flashcard gets a few bytes of CSS (to be measured) and no script, unless it has a program card.
- The wiki's exercises can be items at once: a line in the frontmatter of 30 notes. Its theorems need 59 ids first.
- Most of a theorem's use as a card is recalling the proof's idea; a proof of two pages is a poor back. Writing a flashcard is then better, and a note need not ask for theorems.
- The engine's highlight has to find gaps that contain formulas and `=`. That changes how `==…==` is read on all sites; the two counted do not use it, the others must be checked.
- Block ids gain a second meaning. Renaming one breaks links today; it would also lose learners' history.

Not checked: how a flashcard looks in Moonkale, Obsidian and GitHub; the size of the files for 461 exercises; `\cloze` in KaTeX and in Moonkale; notes of the sites other than the two counted.
