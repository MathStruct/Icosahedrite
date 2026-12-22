#measurement

> The switch commits of the six sites, built with the new engine and compared with Quartz: no URL,
> file or title is lost and no link newly broken. The comparison, the first with the sites' full
> history, found wrong dates on 478 notes; with the fix none differs.

> Sources: measured 2026-12-22 in a Linux container (Node 22) with `tools/baseline.sh`, `tools/parity.ts compare` and `tools/budget.ts`, and a throwaway script (not in the repository) comparing the date shown on each note; Quartz at 4e13764; the sites' `master` of that day: Sophia 02933ed, Moonkale 6b754a0, LenticulumLM 3fd82df, Lenticulum.jl 835195f, CT-ML Wiki e964b70, mathstruct.org dba3457. code: `engine/src/lib/transformers/dates.ts`.

## The comparison

| site | pages | URLs / files / titles lost | links newly broken / fixed | broken links left | static per page (median), Quartz → new |
|---|---|---|---|---|---|
| Sophia | 472 | 0 / 0 / 0 | 0 / 24 | 16 | 236 → 14 KB |
| Moonkale | 899 | 0 / 0 / 0 | 0 / 27 | 56 | 236 → 14 KB |
| LenticulumLM | 28 | 0 / 0 / 0 | 0 / 0 | 1 | 238 → 17 KB |
| Lenticulum.jl | 438 | 0 / 0 / 0 | 0 / 36 | 5 | 239 → 21 KB |
| CT-ML Wiki | 489 | 0 / 0 / 0 | 0 / 0 | 0 | 239 → 25 KB |
| mathstruct.org | 47 | 0 / 0 / 0 | 0 / 0 | 0 | 42 → 20 KB |

`compare` still exits with 2 on Sophia, Moonkale and Lenticulum.jl: it counts the seven folder pages
whose links lead elsewhere, which are the fixed ones ([[QP-002 Folder pages beside a same-named note break their links]]).
mathstruct.org also has a new redirect, `/icosahedrite/`, to this vault's site, which counts as a
broken link until that is deployed. Texts and elements differ as explained in
[[Markdown Pipeline 2026-12-17]] and [[Client Features 2026-12-22]], and where the switch commits
change a note. All six are within the size budget.

## The dates

The new engine showed the date of a note's **first** commit instead of its last: on 99 of Sophia's 360
notes, 121 of Moonkale's 603 and 258 of the CT-ML Wiki's 474, and in the order of the lists. The
other three take their dates from the frontmatter or the filesystem. The earlier comparisons were made
from clones with one commit, where first and last are the same. Fixed, with a test that commits a
file three times; now the 1,851 notes compared (all sites but LenticulumLM) show Quartz's date.

What still differs in the lists: notes of the same date in another order, and folders without a
note, which Quartz dates by the time of the build and the new engine by their newest note.

## Not checked

- The sites as deployed; the sites' own workflows (GitHub Actions, Documenter for the two
  Lenticulum sites), and preview builds of Lenticulum.jl.
- Comments (giscus) and TikZ's fonts: their hosts could not be reached from the container.
