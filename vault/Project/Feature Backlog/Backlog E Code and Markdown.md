#overview

> Section E of the [[Feature Backlog]]: code symbols as the third kind of entity, so a vault links
> into the code it documents and the code's documentation links back, for repositories that mix
> code and a vault (Lenticulum.jl, LenticulumLM), where Documenter.jl's API pages cannot be linked
> from the vault today. Open rows only.

> Sources: Daniel, 2026-12-17 (*Icosahedrite: Feature & Architecture Specification (v2)*,
> section E; row ids follow it, E5 and E6 split its E3); [[Q-ADR-0002 Static, small and not bound to Obsidian]].
> Daniel, 2027-01-01 (the two reviews of Icosahedrite).

Documenter.jl and the engine relate in one of two ways, chosen per repository: **coexistence**
(near term: Documenter.jl keeps building the API pages, the engine reads its output and links both
ways; nothing changes in Lenticulum.jl's or LenticulumLM's pipelines) or **replacement** (E2,
since 2026-12-26: the engine renders the docstring pages itself, with one search and one graph).

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| E12 | TypeScript for the option `code`: exports by file, `/** … */` as docstrings | planned | — | medium | as E11 | this engine's own notes, mathstruct.org; Moonkale has 10 files |
| E13 | sophialang's `.sph` files for the option `code`: definitions by the `namespace` of their file, and their highlighting | planned | the first `.sph` files (B-121 in Moonkale's backlog) | medium | as E11 | Sophia's own language, documented on its site; its form is specified, but no file is written yet |
| E15 | Distinguish a missing name, several matches, a match by the surrounding files and an exact match in a formalization table | proposed | — | high | none | an ambiguous name can go unreported and leave the declaration without its link back |
| E16 | Compare the text readers with optional indexes made by the language tools at the same revision | proposed | — | medium | none for the same definitions | measure what is missed by reading names from text before adding a dependency |
| E17 | Check Lean examples in their project and keep the output with the example as for Julia (E7) | proposed | — | medium | only the output shown | a reader can see the type or goals, and a stale example is caught |
| E18 | Record evidence for each statement, its assumptions and what differs from the claim it supports | proposed | D8, E15 | high | a summary and links at the statement | an informal proof, a narrower Lean result, a numerical check and a counterexample can coexist |
| E19 | Link a figure or claim to the recorded run that produced it, including failed attempts | proposed | D8 | medium | a link, details on demand | reproduce a result without training a model in the site build |
| E20 | Extend the health report to declarations never mentioned, names left unlinked and statements missing an expected formalization | proposed | D8, E15 | medium | none | C12 checks links that exist. A project may also want to see gaps |

E2, the replacement of Documenter.jl, is done in the engine ([[Q-ADR-0023 The engine reads Documenter's pages]]); each repository switches by itself.
E8, E9 and E10 are done too ([[Backlog Done 2026-12]]).

## E12 and E13: more languages

> Asked for by Daniel, 2026-12-28: beside Lean and Julia also Rust, TypeScript and Sophia; code quoted in a text opens its source file on a click, possibly on the right.

**What there is.** `definitionsIn` in `engine/src/lib/sources.ts` reads Julia and Lean from their text ([[Q-ADR-0017 Code is read from its text]]); each further language needs a reader that gives the same `Definition`. Names, pages, lists and excerpts (`engine/src/lib/code.ts`) work from these, but the names that a note may write (`symbolName`), the file endings and `Definition.language` know the two languages only. Links to files are made in one place, `sourceUrl`.

E14, the source beside the page, is done ([[Backlog Done 2026-12]], [[Q-ADR-0026 Source files open beside the page]]). TypeScript files that `code.sources` names have such pages already, highlighted; what is missing is the reading of their definitions.

E11, Rust, is done ([[Backlog Done 2026-12]]); the reader is `engine/src/lib/rust.ts`.

**E12, TypeScript.** There are no modules by name: a symbol is known by its file and its export. Proposed address: `code/<path without ending>/<name>`. The package `typescript` is only a development dependency of the engine; a reader from the text, as for the others, needs none.

**E13, sophialang.** What a `.sph` file is, is accepted (Daniel, 2026-12-26): *SPEC-012 Sophialang Source Files* in Moonkale, `sophia/vault/Specifications/`. It begins with `namespace std.list`, which gives its definitions their names; its place in a folder means nothing. The syntax is the Julia profile's (`function`, `data`, `end`, `#` comments), so much of the reader for Julia and Shiki's Julia grammar can probably serve; not tried. Open:

- There is no file to test with (looked for on 2026-12-28): the sample and a first `std` in `sophia/lang/` are Moonkale's B-121, which waits for B-120.
- SPEC-012 has comments but says nothing of docstrings, so which text documents a definition is to be settled in Sophia. Until then a page would have the signature only.
- Generic functions with methods, and `struct`, have no form in text yet.

For the two languages, try E12 first, then E13.

## What the code establishes

E15 starts with `engine/src/lib/formalizations.ts`. If two namespaces supply the same short
name and neither can be chosen, it is neither found nor missing in the table reader. Test that
case and the one where a second name in the row suggests a file. Resolve the row once, with its
source location, and derive both links from it before rendering Markdown.

E16 keeps [[Q-ADR-0017 Code is read from its text]] as the default. Try the same definition
records from Lean's environment, rust-analyzer, JuliaSyntax or the TypeScript compiler. Compare
overloads, scoped names and source ranges. Record the cost of generating the index separately
from reading it. Neither E12 nor E13 has to wait for this trial.

E17 could run `lake env lean` in a trusted checkout and cache types and goals against the
snippet, imports, dependencies and toolchain. A normal site build should be able to check the
cache without running Lean. Keep proof checks separate from the output of an example.

E18 extends E9's column on what differs. Record separately the claim's standing (open, refuted
or superseded), an informal argument, a formal statement, a checked proof and empirical results.
Link each to the exact assumptions and revision. For Lean, inspect `#print axioms` including
dependencies. Distinguish a proof depending on `sorryAx` from one trusting native evaluation.
A link to a declaration alone warrants neither a proof badge nor a claim of equivalence.

For E19, publish a small record of the code revision, environment, hardware, inputs, parameters,
seeds, date, outputs and the claim tested. Link large artifacts separately. For E20, let a site
choose which statements need evidence and which public declarations to check. Respect names
deliberately left plain and show possible matches for review without making new links.
