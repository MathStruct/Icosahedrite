#overview

> Where the work stands, for the next session to start from: the branch, what was done last,
> what is next with the facts it needs, and what is open. A session that ends updates it; a
> session that starts reads it after `AGENTS.md`. History belongs in git and the notes it points
> to, not here: replace what is stale rather than appending.

> Sources: original to this repository; [[Feature Backlog]], `AGENTS.md`.

**Last updated:** 2026-12-17: backlog sections C–E added from Daniel's specification v2; A4 done, the new engine renders the six vaults' notes as Quartz
does (content links, text and elements compared page by page).

## Branches

| branch | state |
|---|---|
| `main` | what every site builds from; Quartz 4.5.2 with MathStruct's plugins (4e13764) |
| `claude/sharp-cannon-8yw2cq` | the vault, `AGENTS.md`, `tools/` (survey, parity harness, baseline runner), `engine/` (the new engine: vault, slugs, markdown pipeline); Quartz unchanged; not merged |

## Done last

- A4 ([[Backlog Done 2026-12]]): the markdown pipeline, `engine/src/lib/markdown.ts` and
  `engine/src/lib/transformers/`, Quartz's preset transformers ported and run in the same order;
  embeds of notes expanded after every note is rendered; dates; each page records the features it
  uses (`transformers/data.ts`), and KaTeX's and TikZ's stylesheets are linked only where used.
- [[Markdown Pipeline 2026-12-17]]: on the six sites no content link differs from Quartz's; the
  text differs only in quote marks (the engine's smartypants is right), the elements only in seven
  of Sophia's notes with a loose list (CommonMark, the engine's mdast is right). Newly broken links:
  only tag pages (A5) and mathstruct.org's attachments (A6).
- `tools/parity.ts compare` now compares each article's text (whitespace aside) and elements
  (*text differs*, *elements differ*); `tools/site-json.ts` passes `math`, `dateSources` and the
  TikZ cache.

## Next

1. A5 (folder pages, tag pages, alias redirects, 404): closes every missing URL and every newly
   broken link but the attachments. Facts: tags are in each entry's `data.tags` (slugs, inline
   tags included), aliases in `data.aliases` (slugs); folder pages are written at the stand-in
   route of `engine/src/lib/route.ts`; translations are left out of listings
   (`data.translation` is set on them).
2. A6 (attachments, feeds, search index) and A7 (layout; `data.toc`, `data.dates`,
   `data.description`, `data.features` are there for it) can go beside it; A8 loads each
   feature's script where `data.features` names it.
3. A10 and A15 can start any time.
4. Daniel: the size budget of Q-SPEC-001 §6; whether section B is worth doing.
5. Sections C–E (Daniel's specification v2, added 2026-12-17) follow parity: phase 2 starts with
   C22, the two-pass build. While doing A5–A7, keep content loading apart from rendering so
   cards and the pass-1 index plug in without rewriting templates; settle C16 (prefetch or client
   router) and C19 (popovers in place of link previews) when designing A8.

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
