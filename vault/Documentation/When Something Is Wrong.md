---
description: What the messages of a build mean, and what to do.
---

A build stops only for what would harm the site. All else it reports, and goes on.

## The build stops

| message | what to do |
|---|---|
| `there is no option …` | a word in `site.config.ts` that the engine does not know; the list is in [[Site Options]] |
| `… is not …` | an option has the wrong form; the message says which one it takes |
| `Node 22.18 or newer is needed` | update Node |
| `--out … would be emptied, and … is in it` | choose a folder for the site that holds nothing else |
| addresses that would be gone | [[Publishing a Site#Addresses that stay]] |

## The build goes on and says

| message | what it means |
|---|---|
| `links to nothing published` | no note has this name, or it is a draft or ignored. The page shows the text without a link |
| `links to places that are not on their page` | the note is there, but no heading or `^id` of this name. The link leads to the top of the page |
| `KaTeX parse errors in`, `… could not render a formula` | a formula that cannot be read; it is red on the page |
| `the id ^… is used twice` | links lead to the first; rename the second |
| `is left out: it has no id` | a card without an `id`: [[Cards and Relations#Cards]] |

## A page looks wrong

**Every note has the date of today.** The notes have no history: use `fetch-depth: 0` in the workflow, or write `created:` in the frontmatter.

**A link leads to the wrong note.** Two notes have its name. Write the folder too: `[[Algebra/Ideals]]`.

**The frontmatter is ignored.** It is not valid YAML, often because of a `:` in a title. Put the value in quotes: `title: "Rings: an overview"`. A link always needs them: `"[[Ring]]"`.

**A theorem has no number.** It is the only one in its note.

**A diagram stays as its source.** It did not render; the build says why.

**Pages without style, or links that lead to a wrong folder.** `baseUrl` is not where the site is. For `https://me.github.io/my-notes/` it has to be `me.github.io/my-notes`.

**Something else.** [Open an issue](https://github.com/MathStruct/Icosahedrite/issues) with the note, or the smallest part of it that shows the fault.
