---
description: How to give a site its own look, pictures and pages.
---

## Colours and fonts

In `site.config.ts`:

```ts
colors: {
  background: ["#fdf6e3", "#002b36"],  // light and dark
  accent: "#cb4b16",                   // one for both
},
fonts: { body: "Georgia, serif", headings: '"Mine", sans-serif' },
stylesheet: "style.css",               // beside site.config.ts
```

What you do not name stays as it is.

| colour | of what |
|---|---|
| `background` | the page |
| `strong` | headings, links, what is chosen |
| `text` | the text |
| `quiet` | dates, labels, the headings of the side bars |
| `faint` | what is done or hardly there |
| `lines` | borders and rules |
| `accent` | links in the text and ticked boxes (default: `strong`) |
| `highlight` | behind tags and what the mouse is on |
| `marker` | behind marked text and what a search has found |

Colours are written `#rgb`, `#rrggbb` or `#rrggbbaa`. TikZ diagrams take them too. Check that text can be read on its ground in both themes; the engine does not.

The fonts are `body`, `headings`, `title` (the site's) and `code`, each a list as in CSS's `font-family`.

## A stylesheet

The file that `stylesheet` names is loaded by every page, after the engine's. What it names with a relative `url()` is published with it, so a font of your own is

```css
@font-face {
  font-family: "Mine";
  src: url("fonts/mine.woff2") format("woff2");
}
```

The graph's colours for cards and for pages about code are variables that it can set:

```css
:root {
  --graph-card: light-dark(#b0662a, #d9a066);
  --graph-code: light-dark(#3d7299, #7fb2d6);
}
```

`cssclasses: [wide]` in a note's frontmatter puts a class on its page, for a rule that is meant for it alone.

## Icon and pictures

Files in `static/` beside `site.config.ts` stand in place of the engine's:

- `static/icon.png`: the icon in the browser's tab. The option `icon: "static/icon.png"` also shows it next to the site's title.
- `static/og-image.png`: the picture where a page is shared. With `socialImages: true` each page has one of its own instead, with its title and its first diagram or formula.

An image above the title that leads elsewhere, to an organisation for example, is a wordmark: options `wordmarks` and `wordmark`.

## Pages that are not notes

`pages: "../landing"` names a folder with [Astro](https://docs.astro.build) files in `src/pages/` and other files in `public/`. They are built with the notes, and keep their own layout and styles. Each stands in place of the note at its address, so `src/pages/index.astro` is the site's first page.

- Install the packages that they import in that folder. Astro itself is the engine's.
- That folder and the engine's checkout have to be below one common folder other than `/`.

## Several sites that look alike

Options can be in a file that several sites share:

```ts
extends: ["../shared/preset.ts"],
```

The site's own options go over it, and a `static/` beside that file is below the site's own. MathStruct's sites do this with [`mathstruct/preset.ts`](https://github.com/MathStruct/Icosahedrite/blob/main/mathstruct/preset.ts).
