#design

> **Status: accepted (2026-12-22, Daniel; proposed by Claude the same day, built with C22).** Related: [[Q-SPEC-002 The Two Passes and the Index]], [[Q-ADR-0003 Rebuild the engine on Astro]], [[Backlog C Site Improvements]].

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*); `engine/src/loader.ts`.

## Context

Theorem numbers, contextual backlinks, citations and cards need knowledge of every note before a page is
written. Daniel's specification has pass 1 read every page and write an index, and pass 2 render
every page from that index only. The engine already rendered every note and expanded embeds afterwards.

## Options

1. **Pass 1 parses, pass 2 renders**, as specified. A formula or a diagram is rendered once every
   reference is known. The dev server has to render every page again when the index changes.
2. **Pass 1 renders, pass 2 fills in.** Pass 1 renders all of a note that does not depend on other
   notes, which is nearly everything; pass 2 fills in the references and embeds.

## Decision

Option 2. The slow work (math, diagrams, highlighting) is done once for each changed note,
and the dev server only fills in the pages again. Embeds need the rendered notes in any case.

## Consequences

- Pass 2 works on HTML trees. A reference inside a formula (a theorem number in `\text{…}`) cannot be
  filled in; no row asks for it.
- Pass 2 reads the embedded notes besides the index, so it is not "from that index only".
- The index lives in the build's memory; the client files made from it (`static/graph.json`, later the
  fragments of C19) are written with the pages.
