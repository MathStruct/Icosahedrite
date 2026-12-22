#overview

> Section B of the [[Feature Backlog]], dropped on 2026-12-22: fixes to the Quartz engine, for the
> time until the sites switched to the rebuilt one. Quartz is retired (A13), none of the rows was
> done, and each is superseded by an A row, named in *why*.

> Sources: [[Baseline 2026-12-17]]; [[QP-001 Every page downloads every feature]], [[QP-002 Folder pages beside a same-named note break their links]], [[QP-003 Links to missing notes are published silently]].

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| B1 | Folder pages whose links work from both of their URLs (`X/` and `X`): root-relative links on folder pages, or folder links always with a trailing slash ([[QP-002 Folder pages beside a same-named note break their links]], option 1) | dropped | — | medium | none | 87 broken links on seven folder pages of three sites, a 404 checked live; superseded by A5 (the engine writes links root-relative since A3) |
| B2 | `mathstruct/site.sh` lists the links whose target is not in the build after each build, as it lists KaTeX errors ([[QP-003 Links to missing notes are published silently]]) | dropped | — | medium | none | the sites can fix 78 links now; superseded by A15 |
| B3 | The content index fetched only when search or the graph is first used, and the explorer's tree written into the page at build time ([[QP-001 Every page downloads every feature]], option 1) | dropped | — | low | saves 27 KB–1.3 MB gzipped per page | the largest download on four sites; superseded by A6 and A8 (done) |
