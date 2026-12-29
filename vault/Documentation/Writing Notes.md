---
description: Links, embeds, callouts, tabs and the rest of what a note can have.
---

A note is a markdown file, and its name is its title. This page has the syntax that every site has from the start.

## Links

```markdown
[[Citations]]                            the note of that name, in any folder
[[Citations#How to cite|how to cite]]    a heading of it, with a text of your own
[[#Embeds]]                              a heading of this note
[Citations](Citations.md)                a markdown link does the same
```

They read: [[Citations]], [[Citations#How to cite|how to cite]], [[#Embeds]].

A name is enough, without the folder. If two notes have the same name, write the folder with it: `[[Algebra/Ideals]]`. A label may hold formulas and code.

If a link leads to nothing, the page shows its text with a dotted underline and the build lists it. So you can link to a note that you have yet to write.

At the end of a page are its **backlinks**: which notes link to it, each with the words around the link.

### Links to a paragraph

Give the paragraph a name with `^`, at its end or, after a quote or a table, on a line of its own:

```markdown
The empty set is a subset of every set. ^empty

[[Writing Notes#^empty]] leads to it.
```

## Embeds

An `!` before a link shows the thing itself:

```markdown
![[Citations#How to cite]]     a section of another note
![[Citations]]                 the whole note
![[picture.png]]               an image from the vault
![[picture.png|300]]           300 pixels wide
![[picture.png|A torus|300]]   with a description for those who do not see it
```

Sound, video and PDF files work the same way. `![](https://www.youtube.com/watch?v=…)` is a YouTube player.

## Callouts

```markdown
> [!note] A title
> The text, with everything that a note can have.

> [!warning]- Closed at first
> `-` makes it closed, `+` open; either way the reader can fold it.
```

> [!note] A title
> The text, with everything that a note can have.

> [!warning]- Closed at first
> `-` makes it closed, `+` open; either way the reader can fold it.

The types with a colour and sign of their own are `note`, `abstract`, `info`, `todo`, `tip`, `success`, `question`, `warning`, `failure`, `danger`, `bug` and `quote`. `theorem`, `proof`, `example`, `hint` and some more are not boxes but part of the text: [[Theorems, Proofs and Exercises]].

## Tabs

The same thing in several languages:

`````markdown
````tabs
tab: Julia
```julia
square(x) = x^2
```
tab: Haskell
```haskell
square x = x * x
```
Text between the code is markdown.
````
`````

````tabs
tab: Julia
```julia
square(x) = x^2
```
tab: Haskell
```haskell
square x = x * x
```
Text between the code is markdown.
````

## The rest

| written | shown |
|---|---|
| `==marked==` | ==marked== |
| `~~struck out~~` | ~~struck out~~ |
| `->`, `=>`, `<-` | ->, =>, <- |
| `- [x] done` | a ticked box in a list |
| `a claim[^1]`, and `[^1]: Why.` below | a footnote |

Tables are those of GitHub. A fence with a language, ` ```julia `, is coloured, and has a button that copies it.

`%% a comment %%` is left out of the page.

## Tags

`#topology` in the text or `tags: [topology]` in the frontmatter puts a note on the page of that tag. `#topology/knots` is a tag within a tag. Folders have such pages too; a folder's own text is its `index.md`.

## Frontmatter

Lines between `---` at the very top say things about the note:

```yaml
---
title: The Yoneda Lemma
description: Every object is known by the arrows into it.
tags: [category-theory]
aliases: [Yoneda]
status: growing
---
```

None is needed. [[Frontmatter Keys]] has them all.

## What stays private

These are never published: the folders `private/` and `.obsidian/`, what a `.gitignore` leaves out, and what the option `ignorePatterns` names. A note with `draft: true` has no page.

All else in the folder is published, also a file that no note uses: pictures, PDFs, a spreadsheet.

> [!warning] The repository
> If the site's repository is public, so are the notes in it, drafts included.

## Translations

`Note.de.md` beside `Note.md` is its German translation, `Note.zh.md` its Chinese one (`Note.en.md` an English one, on a site in another language). `title` in its frontmatter is its title; without one it has the original's file name. In its text, links are written as in the original and lead to the translations of their targets, where there are some. A translation is not in the search, the graph or the lists.

A page with translations has the languages at its upper right. With the option `languages` ([[Site Options]]) every note has them, and a language it is not translated into leads to the original. The choice is kept in the browser, for all sites at the same address: a page that has a translation into the chosen language opens in it, any other in the original, with a line that says so. A link to a place on a page (`#…`) always opens the page it names, since the headings of a translation are others.

The interface around a translation is in its language; that of the site is set by the option `locale`.
