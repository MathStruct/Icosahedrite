---
description: The parts of the engine, what happens in a build, and where to change what.
---

For those who want to change the engine or find a fault in it. The rules for a change are in [`AGENTS.md`](https://github.com/MathStruct/Icosahedrite/blob/main/AGENTS.md).

## A build

```mermaid
flowchart TD
  options[site.config.ts] --> read
  read[read the vault: files, names, frontmatter] --> one
  one[pass 1: each note to HTML, from its own text] --> index
  index[the index: links, backlinks, statements, edges, cards] --> two
  two[pass 2: embeds, names of statements, broken links] --> pages
  pages[Astro writes the pages] --> after
  after[search index, feeds, attachments, check of the addresses]
```

**Pass 1** knows of the other notes no more than their names. So a note that has not changed need not be rendered again while one writes.

**The index** is made from what pass 1 found, and nothing changes it later.

**Pass 2** fills in what depends on other notes. A new feature that needs another note belongs here: pass 1 leaves a mark, pass 2 replaces it. The contract is [[Q-SPEC-002 The Two Passes and the Index]].

## Where things are

| in `engine/` | what |
|---|---|
| `bin/icosahedrite.mjs` | the command |
| `src/lib/site.ts` | the options, their defaults and checks |
| `src/lib/vault.ts`, `path.ts` | the files of a vault, and how a name becomes an address |
| `src/loader.ts` | the two passes, from the vault to finished notes |
| `src/lib/markdown.ts`, `src/lib/transformers/` | the steps of pass 1, a file for each piece of syntax |
| `src/lib/siteIndex.ts`, `pages.ts` | the index, and pass 2 |
| `src/integration.ts` | what is written after the pages |
| `src/layouts/`, `src/components/` | the page around a note |
| `src/client/` | the scripts in the browser; what is large loads on first use |
| `src/styles/` | the stylesheets, one for each feature, loaded by pages that have it |
| `test/` | the tests, one file for each part |

Outside it, `mathstruct/` has what only the MathStruct sites need, and `tools/` compares two builds and weighs pages.

## Three rules

1. **Static.** No server, no service that a page cannot do without.
2. **Small.** A page loads at most 10 KB of compressed script and data before one does anything. CI measures it.
3. **For all sites.** A feature is an option, not a fork.

Why it is so: [[Q-ADR-0002 Static, small and not bound to Obsidian]] and [[Q-ADR-0003 Rebuild the engine on Astro]]. What the sites rely on: [[Q-SPEC-001 What a Site Relies On]].

## To try a change

```sh
cd engine
npm ci
npm run check && npm test
cd ..
mathstruct/site.sh site vault --serve    # these pages, at localhost:8080/Icosahedrite/
```
