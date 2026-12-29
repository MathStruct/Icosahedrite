---
description: Every option of site.config.ts, with its default.
---

`site.config.ts` exports an object with these options. Two are required, `pageTitle` and `baseUrl`. A build stops at an option that is not here or has the wrong form, and names it.

Paths are from `site.config.ts`, if nothing else is said.

## The site

| option | default | what it does |
|---|---|---|
| `pageTitle` | required | the site's title |
| `baseUrl` | required | where the site is served, without `https://`; it may have a path, `me.github.io/notes` |
| `vault` | `"notes"` | the folder of the notes |
| `extends` | `[]` | files with options that this site's own go over ([[Colours, Fonts and Own Pages#Several sites that look alike]]) |
| `locale` | `"en-US"` | the language of the interface and of dates. The interface has English, German (`de-DE`) and Chinese (`zh-CN`) |
| `languages` | `[]` | the languages offered on every note, `["en", "de", "zh"]`; a note without a translation is shown as it is. Without the option only notes with a translation have a choice ([[Writing Notes#Translations]]) |
| `pageTitleSuffix` | `""` | stands after a page's title in the browser's tab |
| `cname` | `false` | writes a `CNAME` file from `baseUrl`, for a domain of one's own |
| `ignorePatterns` | `[]` | patterns of files that are not published, `["templates", "**/*.canvas"]` |

## What notes can have

| option | default | what it does |
|---|---|---|
| `math` | `"katex"` | the engine for formulas, or a list that is tried in turn: `katex`, `typst`, `mathjax` ([[Formulas and Diagrams#LaTeX or Typst]]) |
| `bibliography` | `bibliography.bib` or `.yaml` in the vault | the files with the works to cite ([[Citations]]) |
| `statuses` | `["stub", "growing", "evergreen"]` | what `status` in a note can say, from the least finished on |
| `code` | none | the program that the notes are about ([[Notes about Code]]) |
| `examples` | none | runs the `@example` blocks of the notes ([[Notes about Code#Examples that run]]) |

`code` is an object:

| in `code` | default | what it is |
|---|---|---|
| `repo` | required | the address of the repository |
| `sources` | required | patterns of the files to read, `["src/**/*.jl"]` |
| `dir` | the build fetches `repo` | where the repository is checked out |
| `ref` | the repository's main branch | the branch, tag or commit to fetch |
| `plain` | `[]` | names that never become links |
| `leanFiles` | `false` | a page for each Lean file |
| `sourcePages` | `true` | links to places in the code lead to a page with the file; `false`: to the repository |

`examples` is an object with `julia`, itself an object:

| in `julia` | default | what it is |
|---|---|---|
| `command` | `["julia"]` | what starts the language |
| `dir` | beside `site.config.ts` | where it is started |
| `depends` | `[]` | patterns of files, from `dir`; if one changes, all examples run again |

## On the page

| option | default | what it does |
|---|---|---|
| `panes` | `false` | a second page beside the first, on a desktop ([[For the Reader#A second page beside the first]]) |
| `split` | `false` | a page with edges has the related pages beside it ([[Cards and Relations#Split pages]]) |
| `related` | `0` | how many notes to name that share links and tags with a note but no link; up to 20 |
| `recentNotes` | none | the newest notes in the right column: an object with maybe `title`, `limit` (3), `folder` (`"blog/"`) and `tags` (`true`) |
| `shortcuts` | `[]` | ids of headings, `["definition"]`, that a note which has them links to below its title |
| `folderOrder` | `[]` | folders that the explorer lists first |
| `footerLinks` | `{}` | links in the footer, `{ GitHub: "https://…" }` |
| `sourceUrl` | none | where the notes' files can be seen, ending in `/`; each note then links to its own |
| `peoplePages` | none | where the names of authors link to: an address, or a folder of this site, `people/` |
| `comments` | none | comments by giscus: `repo`, `repoId`, `category`, `categoryId` ([[Publishing a Site#Comments]]) |
| `commentsEnabled` | `true` | `false` leaves them out, for example in a preview |
| `searchSites` | `[]` | other sites made with this engine that the search looks through: `[{ name: "…", url: "example.org/wiki" }]` |

## Look

All of it is in [[Colours, Fonts and Own Pages]].

| option | default | what it does |
|---|---|---|
| `colors` | the engine's | colours by name, one or a pair for light and dark |
| `fonts` | the engine's | `body`, `headings`, `title`, `code` |
| `stylesheet` | none | a stylesheet that every page loads last |
| `icon` | none | a picture next to the site's title, `"static/icon.png"` |
| `wordmarks` | `{}` | images with a link that can stand above the title, by name: `label`, `href`, `image` (an SVG file), `size` and maybe `titleSize`, each `[width, height]` |
| `wordmark` | `false` | the name of the one that does |
| `socialImages` | `false` | a picture for each page, where it is shared |
| `pages` | none | a folder with pages of one's own that are not notes |

## Dates and feeds

| option | default | what it does |
|---|---|---|
| `dateSources` | `["frontmatter", "git", "filesystem"]` | where dates come from; the first that has one counts |
| `defaultDateType` | `"modified"` | the date that lists and feeds go by: `created`, `modified` or `published` |
| `rss` | `true` | writes `index.xml`, a feed of the newest notes |
| `feeds` | `[]` | folders (`"blog/"`) and tags (`"#topology"`) with a feed of their own |

## Addresses

| option | default | what it does |
|---|---|---|
| `addedPaths` | `[]` | pages that your own script adds after the build |
| `removedPaths` | `[]` | published pages that are to go ([[Publishing a Site#Addresses that stay]]) |

## Variables of the environment

| variable | what it does |
|---|---|
| `SITE_BASEURL` | stands in place of `baseUrl`, for a preview at another address |
| `ICOSAHEDRITE_URLS` | `fail`, `warn` or `off`: what a build does if a published address would be gone |

What decides in the end is [`Options` in `engine/src/lib/site.ts`](https://github.com/MathStruct/Icosahedrite/blob/main/engine/src/lib/site.ts). A test checks that this page has every option that is there.
