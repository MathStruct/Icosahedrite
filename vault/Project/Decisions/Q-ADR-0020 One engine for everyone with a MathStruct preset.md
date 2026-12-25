#design

> **Status: accepted (2026-12-25, Daniel; proposed by Claude).** Related: [[Q-ADR-0001 One shared engine for every site]], [[Q-ADR-0002 Static, small and not bound to Obsidian]], [[Q-ADR-0007 One configuration file per site]], [[Q-SPEC-001 What a Site Relies On]].

## Context

Daniel asked on 2026-12-25 how to separate icosahedrite into the part that is MathStruct's and a library that everyone can use. Little in the engine is MathStruct's own today:

| what | where | today |
|---|---|---|
| the sites the search also looks through | `site.ts`, default of `searchSites` | an option, `[]` turns it off |
| where bylines link to | `site.ts`, default of `peoplePages` | an option |
| the wordmark | `PageTitle.astro`, two SVG files, three options | `wordmark: false` turns it off; its images are in the engine |
| the footer's link | `Footer.astro` | fixed: it names the engine, not the organisation |
| the look | `base.css`, three Inter and JetBrains Mono fonts, `static/icon.png`, `og-image.png` | colours and fonts are CSS variables, but no option sets them |
| how a site is built | `mathstruct/site.sh`, environment variables, a checkout of this repository | no command, no package |

Tried on 2026-12-25: `engine/` packed with `npm pack` (2.3 MB) and installed in an empty folder built two notes with a theorem, without a change to its code. The only trace of MathStruct in the pages was the footer's link. The installation takes 465 MB, mostly for diagrams, formulas and pictures that such a site does not use.

## Options

1. **One engine and a preset.** The engine's defaults are neutral. MathStruct's values are one file of options, as anyone could write one.
2. **Several packages:** a core (vault, links, index), one for mathematics, one for the look, one for MathStruct. Each can be used alone, but every change that crosses them needs releases in order, and their borders would have to be guessed before anyone else uses them.
3. **A general engine in a repository of its own** and MathStruct's as a fork or a wrapper. Two places to fix one defect, which is what [[Q-ADR-0001 One shared engine for every site]] ended.

## Decision

Option 1, in steps that are each of use alone:

1. **The preset.** An option `extends`, a list of options that a site's own go over. `mathstruct/preset.ts` holds the search sites, the people's pages and the wordmark, which becomes a general option for an image above the title. `mathstruct/site.sh` applies it by itself, so **no MathStruct site changes a line**, and their pages stay the same byte for byte. The defaults become neutral.
2. **The look as options:** colours and fonts, as CSS variables that a site sets. A site can already have its own `static/`; it gets its own stylesheet.
3. **A command:** `icosahedrite build`, `dev` and `new`. It does what `site.sh` does with environment variables, which stay as they are for our sites.
4. **The package on npm,** with versions (put off by Daniel, 2026-12-25). Heavy parts (Typst, MathJax, TikZ, Mermaid, social images) become optional dependencies, which a site installs when it uses them. MathStruct's sites go on building from `main`, so npm gets releases when `main` has proven itself there.
5. **Later, when others ask for it:** a public interface for own transformers and components. Until then an own page (`pages`) is the way to extend a site.

Built (G1, 2026-12-25): the preset also holds `static/`, because the default icon and the picture of a shared page were MathStruct's too. The three wordmark options became two, `wordmarks` and `wordmark`; no site set them.

The repository stays one: `engine/` is the package, `mathstruct/` ours.

## Consequences

- Steps 1 to 3 cost our sites nothing and make the engine clearer also for us.
- Step 4 is a promise: options may not change without a new major version, defects of strangers arrive, and the documentation has to be written for people who do not know the vaults. That is the real cost, and it goes on.
- It would be a small engine for notes with mathematics: theorems, diagrams, citations, typed links, flashcards. Quartz and Astro's Starlight are there for everything more general, and [[Q-ADR-0002 Static, small and not bound to Obsidian]] still says no to following Obsidian.
- The licence is MIT with Quartz's notice, which stays because parts were ported from it. The name `icosahedrite` was free on npm on 2026-12-25.

Not checked: Windows, pnpm and Yarn, an installation without the heavy parts, and whether someone else's vault builds.
