#design

> **Status: accepted (retrospective; recorded 2026-12-17 from `MATHSTRUCT.md` and Lenticulum.jl's L-ADR-0004).** Related: [[Q-SPEC-001 What a Site Relies On]].

> Sources: `MATHSTRUCT.md`; Lenticulum.jl `vault/Project/Decisions/L-ADR-0004 The vault builds with the shared MathStruct Quartz.md`.

## Context

Each MathStruct site carried its own copy of Quartz, and the copies drifted: dark-mode TikZ,
Markdown tabs and the wikilink fix each existed in only some of them.

## Options

1. A vendored Quartz per site.
2. One shared engine, with each site keeping only its configuration.
3. One site for all projects.

## Decision

Option 2. A site keeps `site/build.sh`, `quartz.config.ts`, `quartz.layout.ts`, `.tikz-cache/`
and optionally `static/`; `site/build.sh` fetches this repository at `QUARTZ_REF` (default
`main`) and calls `mathstruct/site.sh`. `QUARTZ_DIR` builds with a local checkout instead.

Since Quartz is retired (A13, 2026-12-22): the files are `site.config.ts`, `.tikz-cache/` and
`static/`, and the variables `ICOSAHEDRITE_REF` and `ICOSAHEDRITE_DIR`. The decision stands.

## Consequences

- A fix lands once and reaches every site on its next build.
- A site's rendering can change without a commit in that site; a site can pin `QUARTZ_REF`.
- A change here can break every site at once, so the gates in `AGENTS.md` include a real site build.
