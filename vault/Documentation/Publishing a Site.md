---
description: A site on GitHub Pages, how its addresses stay, and previews of branches.
---

`icosahedrite build` writes the whole site to `public/`. Any host for static files can serve it; there is nothing to run there.

First set `baseUrl` to where the site will be, without `https://`: `me.github.io/my-notes`, or `notes.example.org`. The links on the pages are made from it. A page is a file `Note.html` with the address `/Note`, so the host has to find the one by the other. GitHub Pages does.

## GitHub Pages

Put the folder with `site.config.ts` into a repository. In its settings, under *Pages*, choose *GitHub Actions* as the source. Then add `.github/workflows/deploy.yaml`:

```yaml
name: Deploy
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # the dates of the notes are from git
      - uses: actions/checkout@v7
        with:
          repository: MathStruct/Icosahedrite
          ref: main # better: the commit that you have tried
          path: .icosahedrite
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - run: npm ci --prefix .icosahedrite/engine
      - run: node .icosahedrite/engine/bin/icosahedrite.mjs build .
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: public
      - id: deployment
        uses: actions/deploy-pages@v5
```

- **`fetch-depth: 0`** matters: without the history all notes have the same date.
- **`ref`**: the engine has no releases. With `main` a site gets each change at its next build, wanted or not; with a commit it stays as it is until you name another.
- For a domain of your own, set `cname: true`, and the domain in the settings of the repository.

## Addresses that stay

Others link to your pages. When GitHub builds the default branch, or a pull request to it, the build compares the new site with the one that is online, and **stops if an address would be gone**. It lists which.

| what happened | what to do |
|---|---|
| a note has moved or has another name | give it the old address: `aliases: [old/path]` |
| a page is to go | name it in the option `removedPaths: ["old-page", "old-folder/"]` |
| your own script adds pages after the build | name them in `addedPaths`, so that links to them count |

On your own computer nothing is compared. The variable `ICOSAHEDRITE_URLS` with `fail`, `warn` or `off` decides otherwise.

## Comments

Under each note, kept in the repository's GitHub Discussions, by [giscus](https://giscus.app), which gives you the four values:

```ts
comments: { repo: "me/notes", repoId: "…", category: "Comments", categoryId: "…" },
```

They are loaded from giscus.app. All else works without another host.

## Feeds

`index.xml` is an RSS feed of the ten newest notes; `rss: false` leaves it out. `feeds: ["blog/", "#topology"]` gives a folder and a tag feeds of their own, with the whole text. For a blog set `defaultDateType: "created"`, or a corrected note counts as new.

## Previews of branches

The build script of the MathStruct sites, `mathstruct/site.sh`, can also build branches, each to `/b/<branch>/`. The command `icosahedrite` alone does not. How it is set up is in [MATHSTRUCT.md](https://github.com/MathStruct/Icosahedrite/blob/main/MATHSTRUCT.md).
