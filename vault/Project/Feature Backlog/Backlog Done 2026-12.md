#overview

> The rows of the [[Feature Backlog]] that are done, December 2026, newest first: each with its
> id, what was implemented, the measurement, and where the code and the notes are.

> Sources: original to this repository; the notes and tools named in each entry.

## 2026-12-17

A1: the six vaults surveyed. `tools/survey.ts scan` counts, per site, the syntax (outside code),
the code fence languages, callout types, frontmatter keys, translations and attachments of the
files the engine publishes (each site's `ignorePatterns`, read from its `quartz.config.ts`);
`survey.ts table` prints one column per site. Results in [[Baseline 2026-12-17]] and
[[Q-SPEC-001 What a Site Relies On]] §3: 1,505 notes; wikilinks on all six (18,759), inline math
on five (25,566), ` ```tabs ` in 327 notes, ` ```tikz ` in 72, Mermaid in 28; footnotes,
highlights and foldable callouts unused. Tests: `tools/tools.test.ts`.

A2: the parity harness. `tools/parity.ts weigh` reads a built site: every page's URL, title,
redirect, scripts, stylesheets, other hosts and links; broken internal links, a folder page checked
from both of its URLs, absolute links against the site's base path; gzipped bytes per page, static
and (`--browser N`) as loaded in Chromium. `parity.ts compare` reports URLs missing or added,
retitled pages and links newly broken or fixed between two builds (exit code 2 on missing URLs or
new broken links); `parity.ts summary` prints a table. `tools/baseline.sh` builds sites with a
given engine checkout and runs both tools. Baseline of the six sites: [[Baseline 2026-12-17]]; it
found [[QP-002 Folder pages beside a same-named note break their links]] and
[[QP-003 Links to missing notes are published silently]], and the real-site numbers of
[[QP-001 Every page downloads every feature]]. Tests: `tools/tools.test.ts` (10). Not checked:
`compare` has only run on test fixtures, not on two real builds (there is no second engine yet).
