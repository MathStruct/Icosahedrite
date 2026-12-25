#design

> **Status: accepted (2026-12-25, Daniel; proposed by Claude).** Related: [[Backlog E Code and Markdown]] (E7), [[Q-ADR-0017 Code is read from its text]], [[Q-ADR-0002 Static, small and not bound to Obsidian]].

## Context

A note that shows code and what the code gives is wrong as soon as one of the two changes. Documenter.jl solves this with `@example` blocks, which it runs when it builds. The backlog asked for the same, with the outputs cached by content as TikZ diagrams are. Two things differ from TikZ: a result depends on code outside the note, and to run the code takes Julia, which the sites' build jobs do not have.

## Options

1. **How a block is marked:** a language of its own, ` ```@example name `, as Documenter.jl; or ` ```julia @example name `, a word after the language.
2. **Where the results are kept:** in the note, written by a tool; in the site's folder, committed; only in the build.
3. **When a result is out of date:** when the block changes; when the block or a file it depends on changes.
4. **What the build does when a result is out of date and there is no Julia:** stop; show the old result; show none and say so.

## Decision

Built this way, with the option `examples` of a site; without it nothing runs and such a block is code like any other:

1. ` ```julia @example name `. Editors, GitHub and Obsidian highlight it as Julia, and a site that does not switch the option on loses nothing.
2. The results are in `.example-cache/` of the site's folder, one readable file for each session, to be committed like `.tikz-cache/`. A change of a result is seen in the diff.
3. A result counts for the blocks of its session, the command, the engine's runner, and the files that the option's `depends` names. The version of Julia and of packages is part of it only if `depends` names `Manifest.toml`.
4. The code is shown without a result, and the build's log names the note. A result that no longer fits is never shown.

What fails is shown at its block, named in the log and not cached. The build does not stop, as it does not for a formula or a diagram.

## Consequences

- **A build with the option on runs code from the notes**, with the rights of the build. This is for a site whose notes are written by people who may also change its scripts. The previews of branches (`SITE_BRANCHES`) run theirs too, as they already run a branch's `site.config.ts`.
- Whoever changes an example builds the site once on their machine and commits `.example-cache/`; or the site's build job installs Julia.
- Julia is the only language. Another needs a runner like `engine/src/lib/examples/run.jl` and a line in `examples.ts`.
- Results of sessions that are gone stay in the folder until someone deletes them; it can be deleted as a whole and is made again.
