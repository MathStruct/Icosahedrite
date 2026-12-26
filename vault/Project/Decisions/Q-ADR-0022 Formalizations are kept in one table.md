#design

> **Status: proposed (2026-12-26, Claude, for E9); Daniel accepts or changes it.** Related: [[Backlog E Code and Markdown]], [[Q-ADR-0009 Theorems are callouts with an id]], [[Q-ADR-0021 A name alone leads to its code]].

> Sources: Daniel, 2026-12-25; *Formal Verification in Lean* of Lenticulum.jl at `e5881a5a`; `engine/src/lib/formalizations.ts`.

## Context

A theorem in a note and its proof in Lean should lead to each other. Lenticulum.jl keeps the connection by hand in one table: statement, Lean names, what differs, Julia and its test. It has 159 rows with 908 names. 13 rows link to a theorem by its id, 62 to a note, 81 begin "the same". No docstring in its Lean code names a note.

## Options

1. **At the theorem:** a line in the note. What differs would be written there and in the table.
2. **In the Lean docstring:** next to the proof, but every change of a note's name reaches into the Lean code, and 159 rows would have to move.
3. **In the table:** it exists, is kept up, and has the column that says what differs.

## Decision

The table, with the option `code` of a site:

1. A note with `formalizations: true` in its frontmatter has such tables. The first column is the statement, the second is headed by the language (`Lean`, `Julia`) and names the declarations, the third says what differs under a heading of its own. Further columns stay in the table.
2. A row that links to a theorem by id (`[[Trees#^thm-exact|Trees]]`) is shown after that theorem. One that links to a note is in a list at the end of it, "Formalized in Lean". A row that begins with "the same" belongs to the note of the last row that links to one.
3. A declaration's page says which statement it formalizes.
4. The third column goes along to all three places, unfolded.
5. A name that is not in the code, and an id that is not in the note, are warnings of the build.
6. If several declarations have a name, the one in the files of the row's other names is meant; if that does not decide, the name is treated as in any note.

## Consequences

- Nothing is written twice, and no note of a statement changes.
- In Lenticulum.jl one line switches it on: 14 lines at theorems in 6 notes, lists in 55 notes, and 904 declarations that name their statement. All 908 names are found.
- A note with such a list grows by about half a KB compressed, 5 KB at most. There is no script and no stylesheet.
- A row comes closer to its statement if it links to a theorem by id.
- The table's claims are shown as they are: the engine does not check that a proof is complete (`sorry`) or that it proves the statement.

Not checked: other vaults, Safari, Firefox, phones.
