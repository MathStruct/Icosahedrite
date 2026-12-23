#design

> **Status: accepted (2026-12-23, Daniel; proposed by Claude); §3 changed the same day: IndexedDB instead of SQLite in the app.** Related: [[Flashcards and Learning Data]] (the options in full), [[Q-ADR-0012 The learning app stands apart from the websites]], [[Q-ADR-0013 Flashcards are callouts and decks are lists]], [[Backlog F Flashcards]] (F4, F8, F9).

> Sources: Daniel, 2026-12-23 ("just a table of objects that can be tracked, maybe use straight sqlite or similar"; "an option to say that one does not know the solution but not to reveal the solution"); the packages named under *Context*.

## Context

An app is to schedule reviews of flashcards, exercises and theorems, and later to suggest what to learn next. What it records in the first version decides what is possible later:
what was not recorded cannot be recovered.

- An app that stores only the next date of a card cannot change its scheduler, show statistics it did not foresee, or merge two devices.
- FSRS exists for both programs that are to review cards: `ts-fsrs` 6.0.1 (TypeScript, FSRS-6) and the crate `fsrs` 7.0.0 (Rust, FSRS-6 and FSRS-7). Its grades are
  *again*, *hard*, *good*, *easy*. *Again* supposes that the learner saw the answer after failing.
- SQLite in the browser is about 600 KB compressed (415 KB of WebAssembly, 185 KB of JavaScript, not minified). GitHub Pages cannot send the headers its usual storage mode asks for; its mode
  `opfs-sahpool` is said to need none. Moonkale keeps its own state in SQLite (its ADR-0014).

## Options

**What is stored**

1. The state of each card (due date, stability). Smallest; nothing else can be derived from it.
2. Every answer as an event that is never changed; the rest is computed.

**How much of it**

1. What the scheduler needs: item, time, grade.
2. Also what statistics and recommendations need: time taken, hints, whether the solution was shown, the version of the item.
3. Also other learners' answers, on a server.

**Where**

1. IndexedDB: 3 KB with `idb`; no SQL, and no file that Moonkale can open.
2. SQLite in the app, the same tables in Moonkale.
3. A file of events, one JSON object per line: simple to exchange, poor as the only store.

## Decision

Events; the second amount; IndexedDB in the web app and SQLite in Moonkale, with a file of events for exchange.

### §1 Events

1. The history is a table to which rows are only added. An answer taken back is a further event that names it.
2. An event holds: an id of its own (random), the time, the device, the item, a hash of the item's content as it was, the answer, whether the solution was shown, how many hints were opened, the time taken, and
   for a program card its seed.
3. Two histories are merged by uniting their events by id.
4. Everything else is computed and may be thrown away: due dates, statistics, what is known of a topic. A computed value names the scheduler and version it is from.
5. Not recorded: name, account, address, location, or which pages of the websites are read.

### §2 Answers

| answer | solution shown | effect |
|---|---|---|
| *again*, *hard*, *good*, *easy* | yes | the scheduler sets the next date |
| *don't know, show me* | yes | an *again* |
| *don't know, keep it hidden* | no | not passed to the scheduler; the item is **open** |
| *not now* | no | back in the queue; says nothing about knowledge |

1. An open item returns the next day, then after growing pauses, until it is solved or shown. Only then does the scheduler get a grade.
2. The app offers an open item's hint, and what it requires, before the solution. The learner can list the open items.
3. Whether an item offers *keep it hidden* is part of the item ([[Q-ADR-0013 Flashcards are callouts and decks are lists]] §3).

### §3 Storage and exchange

1. The app keeps content and history in the browser's IndexedDB. Computed values are computed at each start.
2. The whole history can be exported and imported as a file of events from the first version. That is the backup, the exchange with Moonkale, and the way to other programs.
3. This was SQLite until the core was built (Daniel, 2026-12-23: "I rather stay with the simpler variant"). The reasons: the app reads the whole history and computes in memory, so SQL gave it nothing; SQLite made
   the first visit about 490 KB instead of 6 KB, needed a worker, and allowed one tab at a time. What is lost: statistics are written in TypeScript instead of SQL, and the code cannot be shared with Moonkale,
   which was not planned.
4. A browser that deletes a site's data deletes either kind. Against that help the home screen, a request for lasting storage and the export.

### §4 What is built on it

1. In this order: scheduling, statistics, learning paths (what an item requires, declared in the notes), recommendations by rules that can be explained, all on the device.
2. Not in scope: learning from the answers of many learners. It needs a server, consent and an operator, and an ADR of its own.

## Consequences

- The exact tables and the file's format are a specification (Q-SPEC), to be written before the app, since Moonkale relies on it too.
- Dates may differ between the app and Moonkale if their schedulers differ in version or parameters. Both compute from the same events, so nothing is lost.
- The history grows by one row for each answer; its size is not measured (expectation: a few MB after years).
- A corrected item keeps its history, and the hash tells which answers were to the old text. What the app does with them is open.

Not checked: IndexedDB on any phone, in Safari and in Firefox; that an unrevealed miss is better kept from the scheduler (an argument, not a measurement).
