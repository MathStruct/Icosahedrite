#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-17: A1 and A2 done, the baseline of the six sites measured; Q-ADR-0003
(rebuild on Astro) accepted.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`, `tools/` (survey, parity harness, baseline runner); no engine change; not merged |

## Done last

- A1, A2 ([[Backlog Done 2026-12]]): `tools/survey.ts`, `tools/parity.ts`, `tools/baseline.sh`,
  tested in `tools/tools.test.ts`; `hast-util-from-html` declared at the version already locked.
- [[Baseline 2026-12-17]]: the six sites built from `main`, surveyed and weighed. A page on the
  Quartz sites downloads 214 KB of script plus the content index (up to 1.3 MB gzipped).
- New problems: [[QP-002 Folder pages beside a same-named note break their links]] (checked
  live), [[QP-003 Links to missing notes are published silently]]. New rows: A15, section B.

## Next

1. A3, the engine skeleton in `engine/`: Astro 5, a content loader over the whole vault,
   root-relative links (Q-SPEC-001 §4.5). Facts it needs: the URL rules of Q-SPEC-001 §4 and
   `quartz/util/path.ts`; the syntax to support first is Q-SPEC-001 §3 from the top.
2. A10 can start beside it (the budget check in CI with `tools/parity.ts`).
3. Daniel: the engine's name ([[Q-ADR-0004 The engine's name]]); the size budget of
   Q-SPEC-001 §6; whether section B is worth doing; the list of improvements.

## How to rerun the baseline

Clone the six site repositories, make a worktree of `main` (`git worktree add --detach
../engine-main origin/main`), then `tools/baseline.sh ../engine-main <out> <site repos…>`;
tables with `npx tsx tools/survey.ts table <out>/*.survey.json` and
`npx tsx tools/parity.ts summary <out>/*.weight.json`. About two minutes of builds plus the
browser runs.

## Open

- `tools/parity.ts compare` has run only on test fixtures; its first real use is A11.
- The baseline counts no bytes from other hosts (fonts, KaTeX and TikZJax CSS, giscus).
- The vault itself is not published (A14).
