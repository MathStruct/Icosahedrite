#design

> **Status: accepted (2026-12-17, Daniel: "Name it icosahedrite"; proposed by Claude the same day).** Related: [[Q-ADR-0003 Rebuild the engine on Astro]].

> Sources: Daniel, 2026-12-17 ("rename the project to some stone/mineral whose name has not been taken"); measured 2026-12-17: `https://registry.npmjs.org/<name>` (404 = free) and GitHub repository search `<name> in:name`.

## Context

Once rebuilt, the engine is no longer Quartz, and the name would mislead. A mineral keeps the
family resemblance.

| name | npm | GitHub repositories with the name | note |
|---|---|---|---|
| icosahedrite | free | 0 | the first natural quasicrystal: icosahedral symmetry, aperiodic order; long to type |
| petalite | free | 8 | short, easy to say |
| scolecite | free | 2 | hard to say |
| labradorite | free | 19 | known for its play of colour |
| chalcedony | free | 24 | a variety of quartz; hard to spell |
| kyanite, rutile, galena, spinel, apatite, cinnabar, fluorite, beryl, tourmaline, celestine | taken | 59–2367 | |

## Options

When to rename:

1. now;
2. when the first site builds with the new engine;
3. when Quartz is retired (A13).

What to: one of the free names above, or another.

## Decision

The engine is called **icosahedrite**. When: option 2. The new engine carries the name from its
first commit (`engine/package.json`, A3); the repository, `MATHSTRUCT.md` and the `QUARTZ_*`
variables are renamed when the first site builds with it (A11). GitHub redirects the old
repository URL, so existing `site/build.sh` scripts keep working.

## Consequences

- Records keep their `Q-` ids.
- `site/build.sh` in each site, `MATHSTRUCT.md` and the environment variables `QUARTZ_REF` and
  `QUARTZ_DIR` are renamed with the switch.
