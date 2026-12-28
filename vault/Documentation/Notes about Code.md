---
description: Links from notes to functions and files in Julia, Lean and Rust, docstrings as pages, examples that run, formal proofs and Documenter.jl.
---

For notes that are about a program. The languages the engine knows are **Julia**, **Lean** and **Rust**. It reads the source files as text: none of them has to be installed, and what a macro makes is not seen.

## Switch it on

```ts
code: {
  repo: "https://github.com/me/Lenses.jl",
  dir: "..",                  // the checkout, from site.config.ts
  sources: ["src/**/*.jl"],   // the files to read, from there
},
```

Without `dir` the build fetches the repository itself, at `ref` if you name a branch, tag or commit.

## Names become links

| written | leads to |
|---|---|
| `` `lens` ``, `` `lens(x)` `` | the page of that function, if the code has one of the name; if several, a list of them |
| `` `Lenses.lens` `` | the one of that module |
| ``[`lens`](@ref)`` | the same, as Documenter.jl writes it |
| `` `src/lens.jl:42` `` | that line of the file, as it was when the site was built |

A function that a note names gets a page: signature, docstring, its place in the repository, and the notes that speak of it. If a name in backticks is not meant as code, list it: `plain: ["alpha"]`.

## The source beside the text

A click on such a link opens the page of the function, or the file at its line, **beside the text**, on a site with the option `panes` and a window at least 1200 pixels wide. With Ctrl (⌘) it opens in a new tab as any link does. Elsewhere it is an ordinary link.

Each source file that something on the site links to has a page of its own, highlighted, with a link to it in the repository. These pages are not in the search or the graph. With `sourcePages: false` within `code` there are none, and the links lead to the repository.

## Show the code itself

````markdown
```@file src/lens.jl#lens
```
````

shows the definition of `lens` as it is in the file today, and below it a link to the place in the file. After the `#` there can also be a region, between `# region: name` and `# endregion`, or lines, `#L10-L20`. For lines the build asks for a short hash, and warns when they are no longer the same.

## Examples that run

```ts
examples: { julia: { command: ["julia", "--project=.."], dir: "..", depends: ["src/**/*.jl"] } },
```

A block marked with `@example` is run by the build, and what it prints and returns stands below it:

````markdown
```julia @example squares
x = 3      # hide
x^2
```
````

- Blocks with the same name run one after another in one session. A line that ends in `# hide` is run and not shown.
- `alt="…"` after the name describes a picture that the block gives.
- The results are kept in `.example-cache/` beside `site.config.ts`. **Commit it**: a build then needs Julia only if a block, or a file that `depends` names, has changed.
- If there is no Julia then, the code is shown without its result and the build says so. An old result is never shown.

> [!warning] It runs what the notes say
> with the rights of whoever builds the site. Switch it on only if you trust all who can write the notes.

## Rust

```ts
sources: ["crates/**/*.rs"],
```

The crates' names and where they begin are read from their `Cargo.toml`.

| written | leads to |
|---|---|
| `` `Store::open` ``, `` `store::Store::open(path)` `` | that method; the path may be the one your users write, `store::Store`, wherever the type is defined |
| `` `Error::Io` ``, `` `Config::limit` `` | the enum or struct, which is shown with its variants and fields |
| `` `crate::config::load` `` | the item of the crate that the note is in |
| `` `my-lens` `` | the crate, by its package's name if that has a `-` or `_` |
| `` `Store` ``, `` `parse_line` ``, `` `open()` `` | the item of that name, or a list if there are several |

- A plain word such as `` `open` `` stays as it is, unless the note stands beside the file that defines it (`store.md` at `store.rs`) or names that file nearby. `` `open()` `` means a function, and no type's method: write `` `Store::open` ``.
- `Result`, `Vec` or `u64` alone are Rust's own. Items of other crates are no links, and neither are methods that you add to their types.
- Links in doc comments work, those to items and those to files. A `` `store.md` `` in one leads to the note.
- Two crates in one package, `src/lib.rs` and `src/main.rs`, would have one name: the second is shown as `my_lens::bin::my_lens`. Tests are `my_lens::test::name`.

## Lean

- `<lean:Nat.add_comm>` is a badge that leads to Mathlib's documentation; `[text](lean:Nat.add_comm)` is a link. Both work on every site, without the option `code`.
- `leanFiles: true` within `code` makes a page for each Lean file, with its texts and declarations in order.

### Formal proofs

A note with `formalizations: true` in its frontmatter has a table of which statement is proved where:

```markdown
| statement | Lean | what differs |
|---|---|---|
| [[Trees#^thm-exact]] | `exact` | finite variables only |
```

Each row is shown at its theorem and on the page of the declaration. A row that links to a note without an id is listed at the end of that note.

## Pages of Documenter.jl

With `code`, a package's `docs/src` can be notes as they are. `@docs`, `@autodocs`, `@index`, `@ref`, `@id`, `@example`, `@cite`, `@bibliography` and `!!! note` are understood; `@eval` and `@raw` are left out with a warning. The build names exported functions without a docstring. It makes one version of the site, not one for each release. What is the same and what is not is in [[Q-ADR-0023 The engine reads Documenter's pages]].
