#overview

> Section F of the [[Feature Backlog]]: flashcards written in the notes or taken from what the notes already have, studied in
> an app of their own that downloads decks from MathStruct's sites, works offline and schedules reviews. Open rows only.

> Sources: Daniel, 2026-12-23 (front and back, cloze, cards that are a small game or animation in TypeScript, and later a simple app,
> "maybe tauri", with scheduling as AnkiDroid's); the design below is by Claude; what is decided is in the ADRs named at the end;
> [[Q-ADR-0002 Static, small and not bound to Obsidian]]; [[Q-ADR-0010 Proofs, hints and solutions fold]].

## The design the rows would implement

**A site stays static.** It publishes cards; when a card is due is known only to the reader's device. Nothing here needs a server or an account.

**Names.** A *flashcard* is not a *card* of [[Backlog D Cards and the Split Layout]]: that one is an entity with typed edges. A card of D1 could
later be a source of flashcards.

**Written cards** are callouts, as theorems are:

```markdown
> [!flashcard] What does a functor preserve?
> Identities and composition.

^card-functor

> [!flashcard]
> A left adjoint preserves ==colimits==, a right adjoint ==limits==.

^card-adjoint-limits
```

- With a title, the title is the front and the text the back. Without one, each `==…==` is a gap, and a card of its own. No site uses `==…==` today (A1's
  survey), and Anki's `{{c1::…}}` clashes with the braces of LaTeX. A gap within a formula needs a macro of its own, e.g. `\cloze{…}`.
- The id is required: the reader's history hangs on the page's address and the id, so that a corrected card keeps it.

**Cards that exist already.** An exercise with its solution (461 in the CT-ML Wiki) and a theorem with its proof are a front and a back. A note says so
once in its frontmatter (which key: open), and they are items a deck can list, without being written again.

**Cards that are a program.** A site keeps modules, e.g. `site/flashcards/compose-arrows.ts`; a card names one and gives it parameters. A module draws into the
element it is given and reports an answer (right, wrong, or a grade), so that a game, an animation or a question with new numbers each time is scheduled
like any other card. It is bundled with all it needs, or it could not work offline. In the app it runs in a sandboxed frame: it is code from a website.

**Decks and items** are files beside the pages, e.g. in `static/decks/`: the items as HTML, their ids, the decks that list them, and a list of the files they need (fonts, images,
modules) with hashes, so that an update downloads what changed. It says which cards work offline: one with an embed from another host does not.

**The app** is a web page first, on a host of its own, so that it and what it stores are no part of the websites. GitHub Pages lets other origins read its files
(`access-control-allow-origin: *`), so it can load every site's decks, and a service worker keeps them for use offline; installed to the home screen it is an app. Tauri would wrap the same page when something needs it: storage the browser cannot clear, reminders,
a file synchronised between devices.

**Scheduling** need not be written: `ts-fsrs` (MIT, TypeScript) implements FSRS.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| F1 | Flashcards in the notes: `> [!flashcard]` with front and back, or with gaps (`==…==`); on the page the back is folded. ([[Q-ADR-0013 Flashcards are callouts and decks are lists]] §1) | planned | — | medium | static HTML; a few bytes of CSS on pages with one | the smallest useful part: self-testing while reading |
| F2 | Items and decks: each site writes the items its notes offer (F1; exercises, theorems and proofs where a note asks for it) and its decks, tables apart from the notes, as static files; the files each item needs, with hashes; whether it works offline. The format is a specification, since the app and Moonkale rely on it | planned | F1 | medium | none for the pages (files beside them) | every other row reads it |
| F3 | Export to Anki: a deck as a text file Anki imports, formulas as MathJax; no program cards | proposed | F2 | medium | none (files beside the pages) | the cards are of use in AnkiDroid before there is an app |
| F4 | The app's core, outside the website: a queue, FSRS, the history as events in SQLite, export and import | planned | F2 | medium | none for the sites | what F6, F7 and F10 have in common |
| F5 | Program cards: the module's interface (draw, report an answer), `site/flashcards/*.ts` bundled by the engine, two or three examples such as composing arrows or following an element through a diagram | planned | F1, F4 | low | each module, loaded when its card is shown (to be measured) | what a text card cannot ask |
| F6 | The app on the web: `learning.mathstruct.org`, from the repository `MathStruct/Learning`, collects decks from all sites, works offline (service worker) and can be installed | planned | F4 | medium | none for the sites | one queue for all sites, offline, without bothering the websites' readers |
| F7 | The app in Tauri for desktop and phone, if F6 proves too little: lasting storage, reminders, synchronising a file | proposed | F6 | low | none for the sites | only for what the browser cannot do |
| F8 | "Don't know, keep it hidden": an answer that does not reveal the solution, offered by exercises and proofs; the item stays open, a hint or what it requires is offered (Daniel, 2026-12-23) | planned | F4 | medium | none for the sites | an exercise is not spoiled by admitting that one is stuck |
| F9 | Learning paths and recommendations on the device: what an item requires, declared in the notes; the next item for a goal | planned | D1, F4 | low | none for the sites | an order through the material for one learner |
| F10 | Reviews in Moonkale, with the same decks and history (built there) | planned | F2 | low | none for the sites | Daniel, 2026-12-23: "Would be good" |

## Decided

Answered on 2026-12-23: a deck is a table apart from the notes; exercises and theorems are items when a note asks for it; the web app comes
before Tauri and stays out of the website; Moonkale should review cards too. What follows from it, and the options, are in
[[Flashcards and Learning Data]], and decided in [[Q-ADR-0011 Learning data is a list of events]], [[Q-ADR-0012 The learning app stands apart from the websites]]
and [[Q-ADR-0013 Flashcards are callouts and decks are lists]], all accepted on 2026-12-23. Where the design above differs, the ADRs hold.

Checked, 2026-12-23: the size of `ts-fsrs` 6.0.1 (bundled with esbuild, gzip), its licence, and the header above on `mathstruct.org`. Not checked: Anki's
import, how long browsers keep the storage of a page that is not installed, Tauri on phones, and every cost called an expectation or "to be measured".
