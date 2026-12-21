#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-21: A7 done; the new engine has its page shell and the MathStruct look,
and its pages match Quartz's on the six sites but for differences that are explained.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`, `tools/` (survey, parity harness, baseline runner), `engine/` (the new engine: vault, slugs, markdown pipeline, list pages and redirects, feeds and search index, layout and components); Quartz unchanged; not merged |

## Done last

- A7 ([[Backlog Done 2026-12]]): `engine/src/layouts/Page.astro`, `engine/src/components/`,
  `engine/src/styles/`; the data in `engine/src/lib/shell.ts` and `tree.ts`.
- [[Page Shell 2026-12-21]]: a plain note loads 1.3 KB of script; no URL, file or link missing.
- `static/contentIndex.json` has to stay until the last site has left Quartz (A13): the Quartz
  sites' search fetches it from every other site.

## Next

1. A8 (client features). `data.features` names what a page uses; `Page.astro` maps features to
   stylesheets, and scripts can go the same way. The row says what the shell expects. Mermaid blocks
   show their source and Quartz's expand button, tabs their first tab, and folded callouts cannot be
   opened until then.
2. A10 and A15 can start any time.
3. Daniel: [[Q-ADR-0005 The page shell without scripts]] (proposed, built that way); the size budget
   of Q-SPEC-001 §6; whether section B is worth doing.
4. Sections C–E (Daniel's specification v2, added 2026-12-17) follow parity: phase 2 starts with
   C22, the two-pass build; settle C16
   (prefetch or client router) and C19 (popovers in place of link previews) when designing A8.

## How to rerun the comparisons

Fetch this branch before starting: another session may have pushed to it.

Clone the six site repositories. Quartz: make a worktree of `main` (`git worktree add --detach
../engine-main origin/main`), then `tools/baseline.sh ../engine-main <out> <site repos…>`. The
new engine: `npm ci` in `engine/`, then `ICOSAHEDRITE=1 tools/baseline.sh <this checkout> <out2>
<site repos…>`. Tables with `npx tsx tools/survey.ts table <out>/*.survey.json` and
`npx tsx tools/parity.ts summary <out>/*.weight.json`; per site
`npx tsx tools/parity.ts compare <out>/<site>.weight.json <out2>/<site>.weight.json`. About two
minutes of builds each, plus the browser runs. Both builds must be weighed by the same
`tools/parity.ts`: a weight file from before A6 has no listings to compare, one from before A4 no article text (weigh
it again with `tools/parity.ts weigh <out>/<site>/public --name <site> --base /<path>/ --out …`).

The engine alone: `cd engine && npm run build` builds this vault into `engine/dist/`;
`ICOSAHEDRITE_SITE=<site.json> ICOSAHEDRITE_OUT=<dir> npx astro build` builds another
(`engine/src/lib/site.ts` names the fields).

## Open

- A vault note `404.md` is not built; the engine's own `404.html` is written (in Quartz two
  emitters race for that file).
- The baseline counts no bytes from other hosts (Quartz's fonts, KaTeX and TikZJax CSS, giscus).
- The vault itself is not published (A14).
- `astro dev` serves folder pages only at their stand-in route, and no attachments, `static/` or
  search index (A9).
- The repository is to be renamed icosahedrite when the first site switches (A11,
  [[Q-ADR-0004 The engine's name]]).
- The parity harness counts quote marks and list looseness as differences, where the engine is the
  correct one ([[Markdown Pipeline 2026-12-17]]); they will show in every comparison until the
  switch.
- Building Lenticulum.jl rewrites its `vault/Bibliography.md` (the site's own step, with either
  engine); restore it in the site checkout after a comparison.
- Sections C–E are not specified beyond Daniel's v2 list: card format, edge types and the
  pass-1 index want a `Q-SPEC` before D1 and C22 start; their costs are expectations.
- Quartz's docs build (CI) runs with the committed `quartz.config.ts`, which is Lenticulum's
  (title suffix " · Lenticulum"); harmless for the smoke test, but misleading.
