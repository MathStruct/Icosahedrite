#overview

> Section G of the [[Feature Backlog]]: what the engine needs so that people outside MathStruct can use it, while our sites stay as they are. The rows are the steps of [[Q-ADR-0020 One engine for everyone with a MathStruct preset]] and wait for its acceptance. Open rows only.

> Sources: Daniel, 2026-12-25 (how to separate the engine into MathStruct's part and a library for everyone).

| id | feature | status | needs | priority | cost | why |
|---|---|---|---|---|---|---|
| G1 | `extends` and `mathstruct/preset.ts`; neutral defaults; the wordmark as a general option | proposed | — | medium | none; our pages stay the same | what is ours is in one file |
| G2 | Colours, fonts and a stylesheet of the site's own | proposed | — | medium | none for our sites | another site need not look like ours |
| G3 | A command: `icosahedrite build`, `dev`, `new` | proposed | G1 | medium | none | a site without our scripts |
| G4 | The package on npm, heavy parts optional, releases, documentation for strangers | proposed | G1, G2, G3 | low | none | `npm install`; the lasting cost is support |
