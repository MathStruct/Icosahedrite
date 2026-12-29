#design

> **Status: accepted (2026-12-29, Daniel; proposed by Claude, built for C32).** Related: [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-SPEC-001 What a Site Relies On]] §4.2, [[Backlog Done 2026-12]].

> Sources: Daniel, 2026-12-29 (translations mirror their articles, a reader selects the language, at least English, German and Chinese, and what is not translated falls back to English); `engine/src/lib/languages.ts`, `engine/src/client/languages.ts`.

## Context

A translation `Note.zh.md` was reached only by a link on its original. A reader who chose Chinese was back in English with the first page that is not translated, and stayed there: the links of an English page lead to English pages.

## Options

1. A copy of every page for each language, in English where it is not translated. No script, but Lenticulum.jl, with 3,665 pages, would have about three times as many, nearly all of them the same twice more.
2. The choice is kept in the browser, and an original that has a translation into the chosen language goes there.
3. A choice for the one page only, as before.

## Decision

Option 2.

- Every note offers the languages of the option `languages`; without it, only notes with translations have a choice. A language that the page is not translated into leads to the original, which says so in a line.
- The choice is in `localStorage`, as the theme is, so the sites of one origin share it. Only a click on a language sets it.
- An original with translations has a line of script in its head that goes to the translation before the first paint. Other pages have none. A translation never leads away, so a link to it shows it to everyone.
- An address with `#…` stays: the headings of a translation have other ids.

## Consequences

- No page is added, and no address changes.
- Without scripts the links to translations work; the choice is not kept.
- Who chose Chinese and opens a link to the English page arrives at the Chinese one, and gets the English one by choosing English.
- Previews, the search and the pane beside the page show the original, also where a click would lead to the translation.
