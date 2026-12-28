---
description: Every key that the engine reads at the top of a note.
---

What stands between the `---` lines at the top of a note. No key is needed. Those that the engine does not know do no harm, so an editor may keep its own there.

## About the page

| key | what it does |
|---|---|
| `title` | the title (default: the file's name) |
| `description` | what search engines and previews show (default: the note's first words) |
| `socialDescription` | another text for where the page is shared |
| `tags` | a list. Tags in the text count too |
| `aliases` | further names: links to them lead here, and so do the addresses `old/path` |
| `authors` | a list, shown as "by …" and linked if the option `peoplePages` is set |
| `created`, `modified`, `published` | dates, `2026-12-28` (default: from git, by the option `dateSources`) |
| `status` | one of the option `statuses`, `stub`, `growing` or `evergreen`: a badge, and the search can be narrowed to it |
| `lang` | the language of the text, `de`, for browsers and screen readers |
| `draft: true` | no page is made |

`date` stands for `created`, `updated` for `modified`, and `author`, `tag` and `alias` for one of the thing.

## How it is shown

| key | what it does |
|---|---|
| `enableToc: false` | no table of contents |
| `comments: false` | no comments under this note |
| `cssclasses` | a list of classes for the site's own stylesheet |
| `layout: split` | related pages beside this one; `plain` for none ([[Cards and Relations#Split pages]]) |

## What it has

| key | what it does | more in |
|---|---|---|
| `math` | `typst`, `latex` or `mathjax`: the engine for this note's formulas | [[Formulas and Diagrams]] |
| `notation: true` | ends with a list of the symbols used; `all` for those of the whole site | [[Formulas and Diagrams#Macros]] |
| `bibliography: all` | lists every work of the bibliography | [[Citations]] |
| `edges` | how the note relates to others | [[Cards and Relations#Edges]] |
| `compare` | notes to show side by side with it | [[Cards and Relations#Two pages side by side]] |
| `path` | an order in which to read a set of notes | [[Cards and Relations#Reading paths]] |
| `items` | which of its exercises, theorems and definitions a learner can be asked | [[Flashcards and Decks#What else can be asked]] |
| `hidden` | whether a learner may keep the answer hidden, for all its items | [[Flashcards and Decks]] |
| `formalizations: true` | its tables name the formal proofs of statements | [[Notes about Code#Formal proofs]] |

A `.card` file has two more, `id` and `page`: [[Cards and Relations]].
