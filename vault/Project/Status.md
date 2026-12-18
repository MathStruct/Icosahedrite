#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-18: A5 done; the new engine writes folder pages, tag pages, alias
redirects and `404.html`, and on the six sites no URL Quartz serves is missing.

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`, `tools/` (survey, parity harness, baseline runner), `engine/` (the new engine: vault, slugs, markdown pipeline, list pages and redirects); Quartz unchanged; not merged |

## Done last

- A5 ([[Backlog Done 2026-12]]): `engine/src/lib/listing.ts` (folder pages, tag pages, alias
  redirects, computed from the notes' data, tested without Astro), rendered by
  `engine/src/pages/[...slug].astro` and `engine/src/layouts/Listing.astro`; `404.astro`.
  Implemented by Codex, reviewed by Claude headless; four alias defects found and fixed with tests
  (triage in the done note).
- [[List Pages 2026-12-18]]: no URL missing on any of the six sites; the 87 links of QP-002 work in
  the engine; newly broken only mathstruct.org's `/index.xml` (33 pages, A6). The 33 links counted
  as attachments on 2026-12-17 are these RSS links. Element differences are the listing pages'
  `<article>` (A7) and the seven loose lists.

## Next

1. A6 (attachments, feeds, search index): `index.xml` is the last newly broken link. A7 (layout;
   `data.toc`, `data.dates`, `data.description`, `data.features` are there, and the listing's
   markup in `Listing.astro` is a stand-in) can go beside it; A8 loads each feature's script where
   `data.features` names it.
2. A10 and A15 can start any time.
3. Daniel: the size budget of Q-SPEC-001 §6; whether section B is worth doing.
4. Sections C–E (Daniel's specification v2, added 2026-12-17) follow parity: phase 2 starts with
   C22, the two-pass build. Listings are computed apart from rendering (`lib/listing.ts`); keep it
   so in A6–A7, so cards and the pass-1 index plug in without rewriting templates; settle C16
   (prefetch or client router) and C19 (popovers in place of link previews) when designing A8.

## How to rerun the comparisons

Clone the six site repositories. Quartz: make a worktree of `main` (`git worktree add --detach
../engine-main origin/main`), then `tools/baseline.sh ../engine-main <out> <site repos…>`. The
new engine: `npm ci` in `engine/`, then `ICOSAHEDRITE=1 tools/baseline.sh <this checkout> <out2>
<site repos…>`. Tables with `npx tsx tools/survey.ts table <out>/*.survey.json` and
`npx tsx tools/parity.ts summary <out>/*.weight.json`; per site
`npx tsx tools/parity.ts compare <out>/<site>.weight.json <out2>/<site>.weight.json`. About two
minutes of builds each, plus the browser runs. Both builds must be weighed by the same
`tools/parity.ts`: a weight file from before A4 has no article text or elements to compare (weigh
it again with `tools/parity.ts weigh <out>/<site>/public --name <site> --base /<path>/ --out …`).

The engine alone: `cd engine && npm run build` builds this vault into `engine/dist/`;
`ICOSAHEDRITE_SITE=<site.json> ICOSAHEDRITE_OUT=<dir> npx astro build` builds another
(`engine/src/lib/site.ts` names the fields).

## Open

- Listing order follows the modified date always; Quartz follows the site's `defaultDateType`
  (the preset's default is `modified`). The engine's site options have no such field yet (A9).
- Listing titles (`Folder: …`, `Tag: …`, `Tag Index`) and the 404 page are in English only;
  Quartz takes them from `i18n(locale)` (A7).
- A vault note `404.md` is not built; the engine's own `404.html` is written (in Quartz two
  emitters race for that file).
- `engine/src/layouts/Note.astro` links KaTeX's CSS 0.16.11 while KaTeX is pinned to 0.16.21
  (seen 2026-12-18, not checked whether it matters).

- The baseline counts no bytes from other hosts (fonts, KaTeX and TikZJax CSS, giscus).
- The vault itself is not published (A14).
- `astro dev` serves folder pages only at their stand-in route (A9).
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
