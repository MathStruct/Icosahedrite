#design

> **Status: accepted (2026-12-23, Daniel; proposed by Claude).** Related: [[Flashcards and Learning Data]] (the options in full), [[Q-ADR-0011 Learning data is a list of events]], [[Q-ADR-0013 Flashcards are callouts and decks are lists]], [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Backlog F Flashcards]] (F4–F7, F10).

> Sources: Daniel, 2026-12-23 ("yeah just keep it out of the normal website. Don't unnecessarily bother users with cookies unless they use something like a personal learning path"; Moonkale reviewing cards "would be good"); Moonkale's ADR-0001.

## Context

- All project sites are under `mathstruct.org`. A browser keeps storage for each host, so a script on any page there can read what any other page there has stored.
- GitHub Pages lets other hosts read its files (`access-control-allow-origin: *` on `mathstruct.org`, 2026-12-23), so an app elsewhere can load every site's decks.
- A browser does not move storage from one host to another. Where the app starts is where its learners' histories stay, unless each exports and imports theirs.
- Safari deletes what a site stored after seven days of use without a visit to it, and counts apart for web apps on the home screen (from search results; the pages were not read in full).
- Moonkale decided against Tauri (its ADR-0001), is written in Rust with Dioxus, and has desktop and mobile builds of its own.

## Options

1. **Part of each website**: a study page beside the notes. Every site gets storage, scripts and questions of consent it does not need.
2. **A path**, `mathstruct.org/learn`: no set-up; the history is within reach of every site's scripts.
3. **A host of its own**, e.g. `learning.mathstruct.org`: one DNS entry; the history is out of the websites' reach.
4. **Tauri from the start**: lasting storage and reminders; five platforms to build, sign and update before anyone has reviewed a card.
5. **Only Moonkale**: one program fewer; a prototype editor is a detour for someone who wants to review ten cards on a phone.

## Decision

The third: a web app on a host of its own.

1. **Separate.** Its own repository, [MathStruct/Learning](https://github.com/MathStruct/Learning), and its own host, `learning.mathstruct.org` (named by Daniel, 2026-12-23, after this ADR was accepted
   with the name open). At `mathstruct.org/Learning`, the other address considered, the history would be within reach of every site's scripts, some of them from other hosts (giscus, cdnjs).
2. **Static.** Files on GitHub Pages, no server, no account, no analytics. Its only requests are for its own files and the sites' decks.
3. **Offline.** Installable; a service worker keeps the app and the chosen decks.
4. **The websites store nothing for it.** A page may link to the app ("practise this page"), no more.
5. **The app stores nothing before the learner starts a deck**, and then only on the device. So there is no banner. It says in a sentence what it keeps and where, with export and delete beside it.
6. **Program cards** run in a sandboxed frame without access to the app's storage. They get parameters and a seed and return an answer.
7. **Moonkale** reviews the same decks and writes the same events, as an extension built there. The two share formats, not code.
8. **A native app is decided later**, after some weeks of use, between Tauri around this app and Moonkale's mobile build. The reasons that would call for it: storage lost by a browser, reminders, a file synchronised
   between devices.

## Consequences

- The host is not changed once learners outside the project use the app. It needs a CNAME entry `learning` → `mathstruct.github.io` at the domain's registrar, and the domain in the repository's Pages settings.
- The websites stay as [[Q-ADR-0002 Static, small and not bound to Obsidian]] has them; the engine only writes files ([[Q-ADR-0013 Flashcards are callouts and decks are lists]]).
- Losing the device or clearing the browser loses the history unless it was exported. The app has to remind of that.
- A second code base to maintain, with its own checks and releases.
- Without a server there is no synchronisation between devices except by file.

Not checked: that the storage of an installed web app lasts on iOS and Android; that nothing needs consent. The European rule (ePrivacy directive, Article 5(3)) covers any storage on a device, not only cookies, and exempts what a
service the user asked for strictly needs; that this app falls under it is a reading, not legal advice.
