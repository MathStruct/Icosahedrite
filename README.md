# icosahedrite

The engine that builds every [MathStruct](https://mathstruct.org) site: a vault of markdown notes in, a
small static site out. It is built on [Astro](https://astro.build) and named after the first natural
quasicrystal.

- [Documentation](https://mathstruct.org/Icosahedrite/Documentation/), built from `vault/Documentation/`: how
  to make a site with it.
- [MATHSTRUCT.md](MATHSTRUCT.md): what it does, which sites use it, and how a site uses it.
- [Its own site](https://mathstruct.org/Icosahedrite/), built from `vault/`: where the work stands, the
  decisions and the backlog.
- [AGENTS.md](AGENTS.md): the working conventions, for people and coding agents.

```sh
mathstruct/site.sh site vault --serve    # http://localhost:8080/Icosahedrite/
```

For notes of your own, without anything of MathStruct's:

```sh
npm ci --prefix engine
node engine/bin/icosahedrite.mjs new ../my-notes
node engine/bin/icosahedrite.mjs dev ../my-notes      # http://localhost:8080
node engine/bin/icosahedrite.mjs build ../my-notes    # -> ../my-notes/public/
```

It needs Node 22.18 or newer.

Until December 2026 this repository was MathStruct's version of
[Quartz](https://quartz.jzhao.xyz) by jackyzha0, and much of the engine is ported from it. The last
commit that contains Quartz is
[1da9008](https://github.com/MathStruct/Icosahedrite/tree/1da90080c158892e6e71d917b9ade8509632c44c).
Both are MIT-licensed ([LICENSE.txt](LICENSE.txt)).
