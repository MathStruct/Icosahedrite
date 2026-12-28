# How the MathStruct sites are built

This repository holds icosahedrite (`engine/`), the engine of every [MathStruct](https://mathstruct.org)
site. A site keeps its notes and one configuration file; a fix or a new feature lands here once, and
every site picks it up on its next build.

| site                                                                        | repository                        | content                            |
| --------------------------------------------------------------------------- | --------------------------------- | ---------------------------------- |
| [mathstruct.org](https://mathstruct.org)                                    | MathStruct/MathStruct.github.io   | `content/`                         |
| [Category Theory & ML Wiki](https://mathstruct.org/CategoryTheory-ML-Wiki/) | MathStruct/CategoryTheory-ML-Wiki | `wiki/`                            |
| [Lenticulum.jl](https://mathstruct.org/Lenticulum.jl/)                      | MathStruct/Lenticulum.jl          | staged by `docs/site/build.sh`     |
| [LenticulumLM](https://mathstruct.org/LenticulumLM/)                        | MathStruct/LenticulumLM           | staged by `docs/site/build.sh`     |
| [Sophia](https://mathstruct.org/Sophia/)                                    | MathStruct/Sophia                 | the repository root                |
| [Moonkale](https://mathstruct.org/Moonkale/)                                | MathStruct/Moonkale               | `markdown/`                        |
| [FiniteFields](https://mathstruct.org/FiniteFields/)                        | MathStruct/FiniteFields           | `vault/` and the notes in `julia/` |

FiniteFields holds the engine at a commit; the others build with `main`.

Two sites outside the organisation build with it too, from `main`:
[ModularEIT](https://github.com/DanielBoigk/ModularEIT.jl) and
[Mage Game](https://github.com/MagierSpieleSchmiede/mage-game) (in German).

## What a note can use

In short; with examples it is in the [documentation](https://mathstruct.org/Icosahedrite/Documentation/)
(`vault/Documentation/`).

|                     | what it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Links               | `[[Note]]`, `[[Note#Heading]]`, `[[Note\|label]]`, where a label may have math or code, `![[embeds]]`, block ids, and markdown links                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Typst and LaTeX     | math with Typst, KaTeX or MathJax, chosen per formula: a chain like `["typst", "katex"]` lets one note mix both. A page pins itself with `math: typst` or `math: latex` in its frontmatter; a ` ```typst ` fence always renders with Typst                                                                                                                                                                                                                                                                                                                                                                                                     |
| Macros              | `macros.tex` (`\newcommand`, for KaTeX) and `macros.typ` (`#let`, for Typst) in the vault's root hold in every note. `\newcommand{\Cat}{\mathcal{C}} % [[Category]]`: the symbol leads to that note. `notation: true` in the frontmatter lists what a note uses, `notation: all` everything                                                                                                                                                                                                                                                                                                                                                    |
| Bibliography        | `[@key, §3]` and `@key` cite a work of `bibliography.bib` (BibTeX) or `bibliography.yaml` (Hayagriva) in the vault's root, or of the files the option `bibliography` names. A note ends with what it cites; one with `bibliography: all` in the frontmatter lists every work                                                                                                                                                                                                                                                                                                                                                                   |
| Cards               | a `.card` file (`id`, `title`, `tags`, `edges`, then Markdown) is a short text that `cards/<tag>` lists and `[[its title]]` links to; a `card` fence shows it in a note. `mathstruct/format-cards.sh <vault>` gives it an id                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Typed edges         | `edges:` in the frontmatter of a card or page, each with `to`, `type` (`generalizes`, `contrasts`, `example`, `requires`, …) and `note`; `requires` also orders the cards of the learning app                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Split pages         | `layout: split` in the frontmatter shows what the page has typed edges with beside it, to be opened there; the option `split: true` does so on every page that has some. `compare: ["[[b]]"]` makes a page with the two side by side                                                                                                                                                                                                                                                                                                                                                                                                           |
| Pages beside a page | with the option `panes`, which the preset switches on, on a desktop: Alt and a click on a link opens its page beside the text, in tabs; a button beside the search lists the theorems, definitions and cards that belong to the page; the columns can be made wider (Q-ADR-0025)                                                                                                                                                                                                                                                                                                                                                               |
| Program cards       | `> [!flashcard] Title` with a fenced block ` ```program <name> `: a card that is a small program, `site/flashcards/<name>.ts`, with the block's parameters (`vault/Project/Program Cards.md`)                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Decks               | `decks/<name>.yaml` in the vault lists flashcards, exercises and theorems to learn (Q-SPEC-003 §5): for the learning app, and as `static/anki/<name>.txt` for Anki                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Code                | with the option `code: { repo: "https://github.com/…", dir: "../..", sources: ["src/**/*.jl"] }`: ``[`lens`](@ref)``, `[[Module.lens]]`, `` `Module.lens` `` and `` `lens` `` lead to a page with the docstring (to a list, if several symbols have the name; `plain: ["alpha"]` names those that stay as they are), `` `src/lens.jl:42` `` to the line on GitHub, and a ` ```@file src/lens.jl#lens ` fence shows the definition as it is (Julia, Lean; Q-ADR-0017, Q-ADR-0021). Without `dir` the build fetches `ref`. With `leanFiles: true` each Lean file has a page with its text and declarations, at `code/lean/<module>` (Q-ADR-0024) |
| Formalizations      | with `code`, a note with `formalizations: true` in its frontmatter and a table `\| statement \| Lean \| what differs \|`: each row is shown at the theorem that it links to by id, else at the end of the note that it links to, and on the page of each declaration (Q-ADR-0022)                                                                                                                                                                                                                                                                                                                                                              |
| Documenter.jl       | with `code`, its pages (`docs/src`) can be notes as they are: `@autodocs`, `@docs`, `@index`, `@id`, `[…](@cite)` and so on; exported names without a docstring are reported (Q-ADR-0023)                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Examples            | with the option `examples: { julia: { command: ["julia", "--project=.."], dir: "..", depends: ["src/**/*.jl"] } }`: a block ` ```julia @example name ` is run when the site is built, and what it prints and gives stands below it; blocks of one name share a session, a line that ends in `# hide` is not shown, `alt="…"` describes a picture. The results are kept in `.example-cache/`, to be committed (Q-ADR-0019)                                                                                                                                                                                                                      |
| Reading paths       | `path: ["[[Set]]", "[[Function]]"]` in the frontmatter, or several such lists by name: the note lists them, and each of them links to the one before and after                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Status              | `status: stub`, `growing` or `evergreen` in the frontmatter shows a badge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Lean                | `<lean:Nat.add_comm>` is a badge that leads to the declaration in Mathlib's documentation; `[text](lean:…)` a link to it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Feeds               | the option `feeds: ["blog/", "#topology"]` gives a folder or a tag a feed of its own, with the whole text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Shared links        | the option `socialImages: true` makes a picture for each page: its title with its first diagram or formula                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| See also            | the option `related: 5` names notes that belong with a page by the links and tags they share                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| TikZ                | ` ```tikz ` fences (the Obsidian TikZJax format), compiled to SVG at build time and cached by content hash. Each diagram also gets a dark-mode variant with its colours remapped                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Mermaid             | ` ```mermaid ` fences, drawn at build time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Tabs                | ` ```tabs ` blocks, e.g. the same code in Julia, Lean and Haskell. Text between the code is markdown                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Callouts            | `> [!note]` and the other types                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Theorems            | `> [!theorem] Name`, then `^thm-name` on a line of its own after it; also `lemma`, `proposition`, `corollary`, `conjecture`, `definition`, `example`, `remark`. A number before the name is kept, else they are counted. `[[Note#^thm-name]]` reads "Theorem 3 (Name) in _Note_"                                                                                                                                                                                                                                                                                                                                                               |
| Proofs, exercises   | `> [!proof]`, `> [!hint]` and `> [!solution]` fold; a proof is open at first (`-` closes, `+` opens). `> [!exercise] 3.9` is written as a theorem is and may hold them as quotes in its quote (`> > [!solution]`). Ids and links as for theorems                                                                                                                                                                                                                                                                                                                                                                                               |
| Bylines             | `authors:` in the frontmatter shows "by …", linked to the person's page on mathstruct.org/people                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Translations        | a note `Note.md` may have a translation `Note.zh.md` beside it. Each links to the other under its title. Translations are reached only through that link: they are left out of the search, the graph, the explorer, listings, backlinks, the sitemap and RSS                                                                                                                                                                                                                                                                                                                                                                                   |

The full contract, with the URLs a site keeps, is `vault/Project/Specifications/Q-SPEC-001 What a Site Relies On.md`.

## How a site uses it

A site keeps only what is its own, in `site/`:

```
site/
  build.sh          fetches this repository into site/.quartz/ and calls mathstruct/site.sh
  site.config.ts    the site's options
  .tikz-cache/      rendered diagrams, committed so CI only renders new ones
  .example-cache/   what the examples gave, committed (only with the option `examples`)
  static/           optional: replaces files of the preset and the engine (e.g. the site's icon.png)
  flashcards/       optional: the modules of program cards
```

The options go over those that all MathStruct sites share, `mathstruct/preset.ts`.

```ts
// site/site.config.ts
export default {
  pageTitle: "Sophia",
  baseUrl: "mathstruct.org/Sophia",
  footerLinks: { GitHub: "https://github.com/MathStruct/Sophia" },
}
```

The options are documented in `engine/src/lib/site.ts` (`Options`); a build stops at one it does not
know. `MathStruct/wiki-template` is a small wiki to begin from, with its options, build script and checks.

```sh
site/build.sh            # -> site/public/
site/build.sh --serve    # live preview, e.g. http://localhost:8080/Sophia/
```

A build ends with a list of the links whose target is not published; on the page they are plain text with
a dotted underline. If `site/build.sh` adds pages of its own after the engine, name their paths in
`addedPaths`, so that links to them stay links.

In CI a build stops if a URL of the live site would be gone. If a note has moved, give it its old path as
an alias (`aliases: [old/path]`); if a page is to go, name it in `removedPaths` (`old/` for a folder with all
below it). The message lists what is lost.

It needs Node 22.18 or newer. `site/build.sh` moves its checkout to `ICOSAHEDRITE_REF` (default
`main`) before every build. To hold a site at a version, set `ICOSAHEDRITE_REF` in its `build.sh` to a
commit.

### A site's own look

```ts
colors: { background: ["#fdf6e3", "#002b36"], accent: "#cb4b16" }, // one, or light and dark
fonts: { body: "Georgia, serif", headings: '"Mine", sans-serif' },
stylesheet: "style.css", // beside site.config.ts; loaded after the engine's
```

What is not named stays as it is. A font of the site's own is declared in its stylesheet
(`@font-face` with `url("fonts/mine.woff2")`), and the file is published with it. The names of the
colours are in `Colors` in `engine/src/lib/site.ts`.

### A site's own pages

With the option `pages: "../landing"`, the engine builds the Astro files in `landing/src/pages/`
with the notes, and copies `landing/public/`. Each stands in place of the note at its address, so
`people/index.astro` is `/people/`. They keep their own layout and styles. Packages they import are
installed in `landing/`; Astro itself is the engine's. The folder and the engine's checkout have to
be below one common folder other than `/`.

mathstruct.org does this since 2026-12-24. What it took, for a site whose pages were built apart:

1. `pages: "../landing"` in `site/site.config.ts`.
2. In `site/build.sh`, in place of the block from `LANDING=` to the end, only
   `[[ -d "$HERE/../landing/node_modules" ]] || npm ci --prefix "$HERE/../landing"`, before the call
   of `site.sh`.
3. In `landing/src/lib/blog.ts`, `const BLOG = join(process.env.ICOSAHEDRITE_VAULT!, "blog")`: a
   path from `import.meta.url` leads elsewhere when the engine builds the file.
4. `astro` out of `landing/package.json`, and `landing/astro.config.mjs` gone.

### Previews of branches

With `SITE_BRANCHES="wip/* draft/*"` in the environment, `site/build.sh` also builds the branches
of `origin` that fit and are not merged, each to `/b/<branch>/` of the site
(`mathstruct/branches.sh`). Such a page says which branch it is of, leads to the same page on the
site or another branch, and asks search engines to stay away. A branch that does not build is left
out. To have this on a site:

1. In the workflow that deploys the site, set `SITE_BRANCHES` for the build step. Its checkout needs
   `fetch-depth: 0`, which fetches all branches.
2. GitHub deploys Pages from the default branch only, so a push to another branch has to start that
   workflow there. Add `.github/workflows/previews.yaml`, with the name of the site's own workflow
   and default branch:

```yaml
name: Previews
on:
  push:
    branches: ["wip/**", "draft/**"]
permissions:
  actions: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - run: gh workflow run deploy.yaml --repo "$GITHUB_REPOSITORY" --ref main
        env:
          GH_TOKEN: ${{ github.token }}
```

Branches of forks are not built: a site's configuration is a program and would run with the rights
of the deployment. Whoever can push a branch can already do that.

## Changing it

1. Change the engine in this repository.
2. Try it on a site without pushing, by pointing the site's build at this checkout:

   ```sh
   ICOSAHEDRITE_DIR=~/Code/Icosahedrite site/build.sh --serve
   ```

3. Run the checks listed in `AGENTS.md`; CI runs them too.
4. Merge to `main`. Each site picks the change up on its next deploy (or rerun the deploy workflow).

`tools/` surveys what the vaults use, compares two builds of a site and checks the size budget.

## Sites still on Quartz

Until December 2026 this repository was a version of [Quartz 4](https://quartz.jzhao.xyz). A site that has
`quartz.config.ts` and `quartz.layout.ts` goes on building as long as its `build.sh` holds the engine at a
commit that has Quartz. The last one is:

```sh
QUARTZ_REF="${QUARTZ_REF:-1da90080c158892e6e71d917b9ade8509632c44c}"
```

Such commits are in the history of `main`, which must therefore never be rewritten. To switch a site,
replace its two Quartz files by a `site.config.ts` with the same settings, and rename `QUARTZ_REF` and
`QUARTZ_DIR` in its `build.sh` to `ICOSAHEDRITE_REF` and `ICOSAHEDRITE_DIR`. A component of the site's
own has no counterpart: there is one layout for all sites.

## The project's records

`vault/` holds this repository's own notes, as in the other MathStruct repositories: where the work
stands (`vault/Project/Status.md`), decisions, problems, specifications and the feature backlog.
`AGENTS.md` gives the working conventions; `vault/Start Here.md` the conventions of the notes.
