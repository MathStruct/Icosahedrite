#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-17: the vault set up; the Astro rebuild proposed.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`; no engine change |

## Done last

- The vault: [[Start Here]], [[Decisions]] (Q-ADR-0001–0004), [[Problem Log]] (QP-001),
  [[Specifications]] (Q-SPEC-001), [[Feature Backlog]] (section A); `AGENTS.md`, `CLAUDE.md`;
  `vault` added to `.prettierignore` (wide tables).
- Baseline measured on Quartz's docs ([[QP-001 Every page downloads every feature]]): 218 KB of
  gzipped script and a 50 KB gzipped content index on every page.

## Next

1. Daniel: accept or change [[Q-ADR-0003 Rebuild the engine on Astro]] and choose a name
   ([[Q-ADR-0004 The engine's name]]); give the list of improvements, which become backlog sections.
2. A1 (survey the other four vaults) and A2 (parity harness): both can start now and do not
   depend on the decision.

## Open

- The six sites have not been built in this session; every number so far is from Quartz's docs.
- The vault itself is not published (A14).
