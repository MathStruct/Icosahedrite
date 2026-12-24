#design

> **Status: accepted (2026-12-24, Daniel; proposed by Claude).** Related: [[Backlog C Site Improvements]] (C4).

## Context

The sites cite by hand. Lenticulum.jl has its 269 works in a BibTeX file, which its own script turns into a note with an id for each.

## Options

1. **Source:** BibTeX, which the papers and Documenter use; Hayagriva, Typst's YAML; both.
2. **Syntax:** Pandoc's `[@key]`; Documenter's `[key](@cite)`; `[[Bibliography#^key]]`, as today.
3. **Style:** author and year; numbers; styles by CSL, which need a processor of several hundred kilobytes and its styles.

## Decision

Built this way:

1. `bibliography.bib` or `bibliography.yaml` in the vault's root, or the files that the option `bibliography` names (Lenticulum.jl: `["../src/refs.bib"]`).
2. `[@key, §3; @other]` reads "(Baez & Courser 2020, §3; Bai et al. 2019)", `@key [§3]` in a sentence "Baez & Courser (2020, §3)", `[-@key]` only the year. Works that would read alike get letters, the same on the whole site.
3. A note that cites ends with its references. `bibliography: all` in a note's frontmatter lists every work, with the notes that cite it; the key is its block id, so `[[Bibliography#^key]]` goes on working.
4. `[@key]` with a key that is not there is reported by the build and stays as written. `@name` in a sentence is a citation only if the name is a key.

## Consequences

- One style for all sites. Another would be a change to `reference` in `engine/src/lib/transformers/citations.ts`.
- BibTeX's `crossref` and `@string` within `crossref` are not followed; no file uses them.
