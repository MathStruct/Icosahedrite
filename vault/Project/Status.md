#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-17: A3 done, the new engine (icosahedrite) builds all six vaults;
Q-ADR-0004 (the name) accepted.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`, `tools/` (survey, parity harness, baseline runner), `engine/` (the new engine's skeleton); Quartz unchanged; not merged |

## Done last

- A3 ([[Backlog Done 2026-12]]): `engine/`, Astro 7.5, a content loader over the whole vault,
  Quartz's slugs and link resolution (checked against Quartz's functions in
  `tools/slugs.test.ts`), links root-relative. Folder pages are rendered at `a/_index` and
  renamed after the build, because Astro cannot write both `a.html` and `a/index.html`
  (`engine/src/lib/route.ts`).
- [[Engine Skeleton 2026-12-17]]: the six sites built with it and compared page by page with
  their Quartz builds. Every note is at its URL; every difference in content links is explained by
  A4 (tags, tabs, math, translations) or A5 (folder listings).
- `tools/parity.ts compare` now compares each page's content links and identifies broken links
  by target; its first real use was this comparison.

## Next

1. A4, the markdown pipeline. Facts it needs: what still differs is listed in
   [[Engine Skeleton 2026-12-17]]; math has to be parsed before wikilinks; the plugins to reuse are
   in `quartz/plugins/transformers/` (they expect Quartz's `BuildCtx` and `vfile.data`).
2. A5 (list pages) and A6 (feeds, attachments, search index) can go beside it; A7 (layout) too.
3. A10 can start any time (the budget check in CI).
4. Daniel: the size budget of Q-SPEC-001 §6; whether section B is worth doing; the list of
   improvements.

## How to rerun the comparisons

Clone the six site repositories. Quartz: make a worktree of `main` (`git worktree add --detach
../engine-main origin/main`), then `tools/baseline.sh ../engine-main <out> <site repos…>`. The
new engine: `npm ci` in `engine/`, then `ICOSAHEDRITE=1 tools/baseline.sh <this checkout> <out2>
<site repos…>`. Tables with `npx tsx tools/survey.ts table <out>/*.survey.json` and
`npx tsx tools/parity.ts summary <out>/*.weight.json`; per site
`npx tsx tools/parity.ts compare <out>/<site>.weight.json <out2>/<site>.weight.json`. About two
minutes of builds each, plus the browser runs.

The engine alone: `cd engine && npm run build` builds this vault into `engine/dist/`;
`ICOSAHEDRITE_SITE=<site.json> ICOSAHEDRITE_OUT=<dir> npx astro build` builds another
(`engine/src/lib/site.ts` names the fields).

## Open

- The baseline counts no bytes from other hosts (fonts, KaTeX and TikZJax CSS, giscus).
- The vault itself is not published (A14).
- `astro dev` serves folder pages only at their stand-in route (A9).
- The repository is to be renamed icosahedrite when the first site switches (A11,
  [[Q-ADR-0004 The engine's name]]).
- Quartz's docs build (CI) runs with the committed `quartz.config.ts`, which is Lenticulum's
  (title suffix " · Lenticulum"); harmless for the smoke test, but misleading.
