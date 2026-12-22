#design

> **Status: accepted (2026-12-22, Daniel; proposed the same day by Claude, built with A9).** Related: [[Q-ADR-0003 Rebuild the engine on Astro]], [[Q-SPEC-001 What a Site Relies On]] §1 and §2, [[Backlog A Astro Rebuild]].

> Sources: the `quartz.config.ts`, `quartz.layout.ts` and `build.sh` of the six sites (2026-12-22); `mathstruct/site.sh`, `engine/src/lib/site.ts`.

## Context

A site is configured for Quartz by two files, `quartz.config.ts` and `quartz.layout.ts`, both calls
into this repository's preset. They are two files only because Quartz's worker threads may not load
the components. [[Q-ADR-0003 Rebuild the engine on Astro]] says that the new engine's configuration
replaces them; open was in which form, and how a build knows which engine a site wants.

What the sites need: comments (every site explains its settings), and values from the environment
(both Lenticulum sites take the address, the API link and the comment threads of a preview build
from it).

## Options

1. **Keep both files** and read them with the new engine. No change in a site, but two of the
   options have no counterpart (`explorer.sortFn` is a function run in the browser, `right` a list of
   Quartz's components), and the preset would have to outlive Quartz.
2. **One data file** (JSON, YAML). No environment, and in JSON no comments.
3. **One TypeScript file**, `site.config.ts`, that exports an object of options and imports nothing.

Which engine builds a site: an argument or variable in the site's `build.sh`, a branch or tag of this
repository (`QUARTZ_REF`), or the presence of the file.

## Decision

Accepted, and built this way:

- option 3. The options are those of `Options` in `engine/src/lib/site.ts`. A site's repository does
  not check types, so the build checks the options and names every wrong one, instead of ignoring it;
- a site that has `site.config.ts` is built with the new engine, every other one with Quartz. The
  site's `build.sh` stays as it is;
- until a site switches, its new configuration waits in `tools/sites/<repository>.config.ts` here,
  where the comparisons use it.

## Consequences

- A switch is one commit in the site: add `site.config.ts`, delete the two Quartz files. Undoing it is
  reverting that commit; no other site is touched.
- `folderOrder` replaces `explorer.sortFn`, `recentNotes` replaces `right`. No site uses `right`.
- Until the switch a changed setting has to be made in both places; `tools/sites/` goes with A11.
- Node 22.18 or newer is needed, which reads TypeScript itself; `site.sh` says so on an older one.
  The sites' workflows ask for Node 22, which is newer.
