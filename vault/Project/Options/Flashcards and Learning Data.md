#design

> What an app for flashcards should record, where it keeps it, and what is built first. Each section gives options and a
> recommendation; the last one lists what was to decide. Nothing here is built. Decided from it on 2026-12-23, as recommended:
> [[Q-ADR-0011 Learning data is a list of events]], [[Q-ADR-0012 The learning app stands apart from the websites]], [[Q-ADR-0013 Flashcards are callouts and decks are lists]].

> Sources: Daniel, 2026-12-23 (quoted below); [[Backlog F Flashcards]]; [[Q-ADR-0002 Static, small and not bound to Obsidian]]; Moonkale's ADR-0001
> (Dioxus instead of Tauri), ADR-0014 (SQLite for its state) and ADR-0030; the packages and pages named under *What was checked*.

## 1. What is settled

Daniel, 2026-12-23:

1. A deck is "something separate, just a table of objects that can be tracked, maybe use straight sqlite or similar".
2. Exercises and theorems become cards "when the note asked for it".
3. A web app comes before Tauri, but is kept "out of the normal website. Don't unnecessarily bother users with cookies unless they use
   something like a personal learning path."
4. Learning tracks of individual users and recommendations do "not belong into the website".
5. Moonkale should be able to review cards too.
6. For some cards at least, a reader can say that they do not know the solution without having it revealed.

## 2. Three kinds of data

| kind | examples | who owns it | where |
|---|---|---|---|
| **content** | items (cards, exercises, theorems), decks, which item needs which | the sites' authors; public | static files of each site |
| **history** | "item X, answered *good*, 14 s, on this day" | the learner; personal | the learner's device |
| **derived** | when an item is due, how well a topic is known, what to do next | nobody: computed | computed from the other two; a cache |

The recommendation everything else rests on: **the history is a list of events that is only added to, and all else is computed from it.** Then the
scheduler can be replaced, a recommendation can be added years later and use the old history, and two devices are merged by
uniting their events. An app that stores only "due on Friday" can do none of this.

## 3. What to track

Each level needs those before it.

| level | what the learner gets | what is recorded | needs |
|---|---|---|---|
| **1 Scheduling** | an item returns when it is about to be forgotten | item, time, outcome | — |
| **2 Insight** | statistics, trouble spots, "this card is badly written" | also: time taken, hints opened, revealed or not, which version of the item, the seed of a program card | level 1 |
| **3 Learning path** | "to understand the Yoneda lemma: these six items, in this order"; progress along it | also: goals; which items were read, not only tested | which item requires which (content) |
| **4 Personal recommendation** | "you are weak in limits, do this before adjunctions" | nothing new; an estimate for each topic, computed on the device | levels 2 and 3, topics for the items |
| **5 Learning from all learners** | difficulty measured, paths that worked for others | everyone's events, on a server | accounts or pseudonyms, consent, an operator |

**Recommended:** record level 2 from the first day, since what is not recorded cannot be recovered, and it is a few more columns. Build levels 1, then 3, then 4. Leave
5 out: it is a different project, with a server and a duty of care for personal data, and nothing before it depends on it.

For level 4, begin with rules one can explain ("requires an item you have not learned") on the graph of what requires what. A statistical model can follow. The literature does
not make the case for a complex one: Khajah, Lindsey and Mozer (2016) found Bayesian knowledge tracing, suitably extended, about as good as a deep network, and it can be
explained. Neither has been tried on material like ours.

Where *requires* comes from: declared in the notes, not guessed from links (a link is often only a mention). The typed edges of D1
([[Backlog D Cards and the Split Layout]]) would hold it. The CT-ML Wiki's *Start Here* has an order of study in stages already, a first path to try.

**Not recorded:** name, address, account, location, or which pages of the websites are read.

## 4. The answers a card accepts

| answer | the solution is shown | what happens |
|---|---|---|
| again, hard, good, easy | yes | the scheduler sets the next date |
| **don't know, keep it hidden** | **no** | recorded as such; the item returns unsolved |
| don't know, show me | yes | counts as *again* |
| not now | no | no statement about knowledge; back in the queue |

"Don't know, keep it hidden" is not *again*. A scheduler takes *again* to mean that the learner failed **and then saw the answer**, so learned something. FSRS has no grade for the rest.
Therefore:

- It is an event of its own and does not go to the scheduler. The item is *open*: it returns after a fixed time (proposed: the next day, then with growing pauses) until it
  is solved or revealed. If it was already learned, that it was forgotten is counted when the answer is finally given or shown.
- The app offers something short of the solution: the item's hint (`> [!hint]` exists), or the items it requires, which is the best moment for level 3.
- The learner may see a list of open items: for exercises this is a list of problems to think about, which suits mathematics better than a deck of vocabulary.
- An item says whether the choice is offered: on by default for exercises and proofs, where working on it is the point; off for definitions and gaps, where it only costs a day.

## 5. Items and decks

An **item** is anything that can be tracked, whether or not it is a flashcard. It has a permanent id, `<site>/<page>#<block id>`, a kind (flashcard, exercise, theorem, program, page), and its content.
A corrected item keeps its id; a hash of its content tells old answers from new ones. If a page moves, the site's redirects ([[Q-SPEC-001 What a Site Relies On]] §4) say where to.

A **deck** is a named list of items, stored apart from the notes. Ways to make one:

1. **A table in a file of the site**, e.g. `decks/adjunctions.csv` or `.yaml`: one line per item, the order kept.
2. **A query**, e.g. all exercises with the tag `limits`.
3. **By the learner in the app**, from any site's items.

**Recommended:** 1 and 3 first. The app holds both in the same tables. 2 can be added; it is only another way to fill the list. A note offers its items by a key in its frontmatter
(proposed: `items: [exercise, theorem]`); `> [!flashcard]` needs none, since writing one is asking for it. An item must have an id, or the build says so.

## 6. Storage

| | size to download | same file in Moonkale | queries for statistics | remarks |
|---|---|---|---|---|
| **A. IndexedDB** (with `idb`) | 3 KB | no, only by export | written by hand | the browser's own database |
| **B. SQLite in the browser** (WebAssembly, file in OPFS) | about 600 KB, once, then offline | yes | SQL | GitHub Pages cannot send the headers that SQLite's usual OPFS mode wants; its `opfs-sahpool` mode is made to do without, but allows one tab at a time (from memory, to be tried) |
| **C. A file of events** (one JSON per line) | none | yes | load all, compute | good for exchange, poor as the only store |

**Recommended: B in the app, C for exchange.** 600 KB would be out of the question on the website, but the app is separate and loads it once. The same tables then serve the web app, a
Tauri app and Moonkale, which chose SQLite for its own state (its ADR-0014). If a trial shows that B does not work reliably on phones, A holds the same tables, and C still
connects it to Moonkale. The export of all events as a file exists from the first version: it is the backup, and the way out.

A sketch, not the specification:

```sql
-- content, copied from the sites; can be thrown away and loaded again
item(id, site, kind, title, front, back, hint, content_hash, offline, allows_hidden)
deck(id, title, source)            -- source: a site's file, or the learner
deck_item(deck, item, position)
requires(item, needs)              -- level 3

-- history; rows are only added
event(id,                          -- random, so that devices can be merged
      at, device, item, content_hash,
      answer,                      -- again | hard | good | easy | unknown_hidden | not_now | read
      revealed, hints, duration_ms, seed, corrects)  -- corrects: an event taken back
goal(id, at, target, ended)

-- derived; a cache
schedule(item, due, stability, difficulty, scheduler)  -- scheduler: which one, and its version
```

**Two devices.** Exporting and importing files comes first. Later a file in a folder the learner already synchronises. A server for it would be level 5's burden without its use.

**The scheduler.** FSRS in both worlds: `ts-fsrs` (TypeScript, FSRS-6) and the crate `fsrs` (Rust, FSRS-6 and FSRS-7). Both have default parameters, so it works from the first review. App and Moonkale must
use the same version and parameters, or dates jump; since dates are computed from events, one side recomputing is harmless.

## 7. Where the app lives

| | for | against |
|---|---|---|
| **A. A path**, `mathstruct.org/learn` | no set-up | a browser keeps storage per host: every script on every MathStruct page could read the history |
| **B. A host of its own**, e.g. `learning.mathstruct.org` | the history is out of the websites' reach; "not part of the website" is true technically too | one DNS entry; decks come from another host, which GitHub Pages permits |
| **C. Inside Moonkale only** | one app fewer | nobody reviews cards on a phone in a prototype editor |

**Recommended: B**, in a repository of its own, static files on GitHub Pages, installable, offline by a service worker. This has to be right at the start: a browser does not move storage to
another host, so a later change would cost each learner an export and import.

**Then Tauri or not?** Safari deletes what a site stored after seven days of use without a visit to it, but counts apart for apps on the home screen. If an installed web app keeps its data, Tauri
adds reminders and a real file, little more. Moonkale decided against Tauri (its ADR-0001) and has its own mobile build, so the native app might as well be Moonkale. **Recommended:** decide after the web
app has been used for some weeks.

**Moonkale** reviews the same items as an extension: it reads the same deck files, writes the same events, schedules with the Rust crate. What the two share is a specification, not code.

**Program cards** run in a sandboxed frame without access to the app's storage; they get parameters and a seed, and give back an answer.

## 8. Cookies and consent

- **The websites** set nothing new. (They keep the theme, the folders opened in the explorer and whether the graph is open in `localStorage`, on the reader's device.) A site may link to the app: "practise this page".
- **The app** stores nothing until the learner starts a deck, and then only on the device. No analytics, no account, no requests except for decks.
- The European rule (ePrivacy directive, Article 5(3)) is about storing on a device, by cookie or otherwise, and exempts what a service the user asked for strictly needs. A history the
  learner asked the app to keep should be that, so no banner. This is a reading, not legal advice, and was not checked by a lawyer.
- Level 5 would change all of this: personal data on a server, with consent, access, deletion, and pupils among the learners.

## 9. A first version

1. The specification of items, decks and events, and a trial of SQLite in the browser on an Android phone and an iPhone (one page, one table, a week).
2. The engine writes items and decks (F1, F2). The CT-ML Wiki's 461 exercises are the first content.
3. The app: one queue, five answers, statistics, export. Used by us for some weeks.
4. Then in the order of what is missed: program cards, Moonkale, learning paths.

## 10. What was to decide

| # | question | recommended | becomes |
|---|---|---|---|
| 1 | Is the history a list of events, all else computed? | yes | Q-ADR-0011 |
| 2 | Which levels of §3 are in scope? | record 2, build 1, 3, 4; not 5 | the same |
| 3 | SQLite in the app, a file of events for exchange? | yes, after the trial | the same; since 2026-12-23 IndexedDB in the app (Q-ADR-0011 §3) |
| 4 | A host of its own, and its name? | yes; `learning.mathstruct.org` | Q-ADR-0012 |
| 5 | Web app first, native later or by Moonkale? | yes, decide later | the same |
| 6 | "Don't know, keep it hidden": on for exercises and proofs, off for the rest? | yes | Q-ADR-0013 |
| 7 | Decks as tables in files of the site, and by the learner? | yes | the same |

Where an ADR and this note differ, the ADR holds. Three ADRs rather than one, since the third is the engine's and can be accepted, and built, without the others.

## What was checked

On 2026-12-23. **Measured:** compressed sizes (`gzip -9`) of `idb` 8.0.4 (3.4 KB) and `@sqlite.org/sqlite-wasm` 3.55.0 (415 KB of WebAssembly, 185 KB of JavaScript that is not minified);
`access-control-allow-origin: *` on `mathstruct.org`. **Read in the packages:** the grades and the FSRS version of `ts-fsrs` 6.0.1; the readme of the crate `fsrs` 7.0.0; that SQLite's package asks for the headers and
has `opfs-sahpool`. **From search results, the pages not read in full:** Safari's seven days and the home screen ([WebKit bug 237350](https://bugs.webkit.org/show_bug.cgi?id=237350),
[Apple's forum](https://developer.apple.com/forums/thread/710157)); [How Deep is Knowledge Tracing?](https://arxiv.org/abs/1604.02416);
the [EDPB's guidelines on Article 5(3)](https://edpb.europa.eu:443/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf). **Not checked:** the exemption in Article 5(3), from general knowledge; SQLite in
any browser; how other apps treat an unrevealed miss; anything about learning outcomes.
