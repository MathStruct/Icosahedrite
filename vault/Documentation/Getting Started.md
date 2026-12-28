---
description: From nothing to a site on your computer, in four commands.
---

You need [Node](https://nodejs.org) 22.18 or newer, and git.

## A site of your own

```sh
git clone https://github.com/MathStruct/Icosahedrite.git
npm ci --prefix Icosahedrite/engine
node Icosahedrite/engine/bin/icosahedrite.mjs new my-notes --title "My notes"
node Icosahedrite/engine/bin/icosahedrite.mjs dev my-notes
```

Open `http://localhost:8080`. There are two notes to begin with. Change one, save it, and the page shows the change.

The second command installs the engine's packages, about half a gigabyte, most of it for diagrams and formulas. That is on your computer only; no page of the site carries it.

> [!tip] A shorter name
> The commands below are written `icosahedrite`. To have them so, put this in your shell's settings, with the path of your checkout:
>
> ```sh
> alias icosahedrite="node ~/Icosahedrite/engine/bin/icosahedrite.mjs"
> ```

## What is in the folder

```
my-notes/
  site.config.ts    the site's options
  notes/            the notes; each .md file is a page
    index.md        the first page
  .gitignore        leaves out public/, which is made by a build
```

`site.config.ts` has the least that a site needs:

```ts
export default {
  pageTitle: "My notes",
  // where the site will be, without https://
  baseUrl: "example.org",
  // the folder of the notes, from here
  vault: "notes",
}
```

Every other option is in [[Site Options]]. A build stops at an option that it does not know, and names it.

You may have a folder of notes already, an Obsidian vault for example. Let `vault` lead to it, `"../vault"`. The engine changes nothing in it.

## The commands

| command | what it does |
|---|---|
| `icosahedrite new DIR` | begins a site in `DIR`. What is there already stays |
| `icosahedrite dev [DIR]` | serves the site on this computer and shows a note again when it changes |
| `icosahedrite build [DIR]` | writes the site to `DIR/public` |

Without `DIR` it is the folder you are in.

| option | for | what it does |
|---|---|---|
| `--title TEXT` | `new` | the site's title, "My notes" without it |
| `--port N` | `dev` | another port than 8080 |
| `--vault DIR` | `dev`, `build` | another folder of notes than the option `vault` names |
| `--out DIR` | `build` | another folder for the site. **What is in it is deleted first** |

## Next

Write a few notes: [[Writing Notes]] has the syntax. When you want others to read them, go on to [[Publishing a Site]].
