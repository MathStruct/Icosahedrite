#overview

> Section F of the [[Feature Backlog]]: flashcards written in the notes or taken from what the notes already have, studied on
> the site, and in an app that downloads decks from MathStruct's sites, works offline and schedules reviews. Open rows only.

> Sources: Daniel, 2026-12-23 (front and back, cloze, cards that are a small game or animation in TypeScript, and later a simple app,
> "maybe tauri", with scheduling as AnkiDroid's); the design below is a proposal by Claude, not decided;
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
once in its frontmatter (which key: open), and they are in its deck without being written again.

**Cards that are a program.** A site keeps modules, e.g. `site/flashcards/compose-arrows.ts`; a card names one and gives it parameters. A module draws into the
element it is given and reports an answer (right, wrong, or a grade), so that a game, an animation or a question with new numbers each time is scheduled
like any other card. It is bundled with all it needs, or it could not work offline. In the app it runs in a sandboxed frame: it is code from a website.

**A deck** is a file beside the pages, e.g. `static/decks/<deck>.json`: the cards as HTML, their ids, and a list of the files they need (fonts, images,
modules) with hashes, so that an update downloads what changed. It says which cards work offline: one with an embed from another host does not.

**The app** can be a web page first. All project sites are under `mathstruct.org`, so a page there reads every deck, and a service worker keeps decks for
use offline; installed to the home screen it is an app. Tauri would wrap the same page when something needs it: storage the browser cannot clear, reminders,
a file synchronised between devices. GitHub Pages lets other origins read its files (`access-control-allow-origin: *`), so the Tauri app can load decks too.

**Scheduling** need not be written: `ts-fsrs` (MIT, TypeScript) implements FSRS.

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| F1 | Flashcards in the notes: `> [!flashcard]` with front and back, or with gaps (`==…==`); on the page the back is folded. Needs an ADR for the syntax and the ids | proposed | — | medium | static HTML; a few bytes of CSS on pages with one | the smallest useful part: self-testing while reading |
| F2 | Decks: `static/decks/<deck>.json` per site, from the cards of F1 and from exercises, theorems and definitions a note offers; the files each card needs, with hashes; whether it works offline. The format is a specification, for the app and others rely on it | proposed | F1 | medium | none for the pages (files beside them) | every other row reads it |
| F3 | Export to Anki: a deck as a text file Anki imports, formulas as MathJax; no program cards | proposed | F2 | medium | none (files beside the pages) | the cards are of use in AnkiDroid before there is an app |
| F4 | Study page: a site's decks, one card at a time, with FSRS; the history in the browser, exported and imported as a file | proposed | F2 | medium | none elsewhere; on this page `ts-fsrs` (7.2 KB compressed, whole) and its own script | study without installing anything; the core of F6 |
| F5 | Program cards: the module's interface (draw, report an answer), `site/flashcards/*.ts` bundled by the engine, two or three examples such as composing arrows or following an element through a diagram | proposed | F1, F4 | low | each module, loaded when its card is shown (to be measured) | what a text card cannot ask |
| F6 | The app: a page under `mathstruct.org` that collects decks from all sites, works offline (service worker) and can be installed; a repository of its own | proposed | F2, F4 | low | none for the sites | one queue for all sites, offline |
| F7 | The app in Tauri for desktop and phone, if F6 proves too little: lasting storage, reminders, synchronising a file | proposed | F6 | low | none for the sites | only for what the browser cannot do |

## To decide first

1. Whether a deck is a note, a folder, a tag or a whole site.
2. Whether theorems and exercises are in a deck unless a note says no, or only when it says yes.
3. F6 before F7, as proposed, or Tauri from the start.
4. Whether Moonkale should review flashcards; if so, the format of a history belongs in F2's specification.

Checked, 2026-12-23: the size of `ts-fsrs` 6.0.1 (bundled with esbuild, gzip), its licence, and the header above on `mathstruct.org`. Not checked: Anki's
import, how long browsers keep the storage of a page that is not installed, Tauri on phones, and every cost called an expectation or "to be measured".
