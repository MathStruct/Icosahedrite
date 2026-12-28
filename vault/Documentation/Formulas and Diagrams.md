---
description: LaTeX and Typst formulas, macros for the whole site, TikZ and Mermaid diagrams.
notation: true
---

Formulas and diagrams are drawn when the site is built. A page carries the result, and no program that draws it.

## Formulas

`$…$` in a line, and `$$` on lines of their own for one that stands alone:

```markdown
A natural transformation $\eta \colon F \Rightarrow G$ has a component for each object:

$$
G(f) \circ \eta_X = \eta_Y \circ F(f)
$$
```

A natural transformation $\eta \colon F \Rightarrow G$ has a component for each object:

$$
G(f) \circ \eta_X = \eta_Y \circ F(f)
$$

A reader who copies a formula gets its source. In the browser it needs no script.

### LaTeX or Typst

LaTeX is drawn by KaTeX. The option `math` chooses another engine, or several that are tried in turn for each formula:

```ts
math: "katex",             // the default
math: ["typst", "katex"],  // Typst's syntax, and LaTeX's where that fails
math: "mathjax",           // what KaTeX does not know
```

With a list one note can mix both. `math: typst` or `math: latex` in a note's frontmatter holds for that note alone. A ` ```typst ` fence is Typst on every site:

````markdown
```typst
sum_(k=1)^n k = (n(n+1))/2
```
````

```typst
sum_(k=1)^n k = (n(n+1))/2
```

## Macros

A file `macros.tex` in the notes' folder has macros for all notes; `macros.typ` does the same for Typst with `#let`.

```latex
\newcommand{\Cat}{\mathcal{C}}        % [[Cards and Relations|a category]]
\newcommand{\Hom}[2]{\Cat(#1, #2)}
\DeclareMathOperator*{\colim}{colim}
```

What stands behind `%` says what the symbol means. Its first link is the definition, and each use of the symbol in a formula leads there: $\Cat$ on this site does. With KaTeX only.

A note with `notation: true` ends with a list of the symbols it uses, as this one does. `notation: all` lists those of the whole site.

## TikZ

A ` ```tikz ` fence has LaTeX's preamble without the `\documentclass`, then the document:

````markdown
```tikz
\usepackage{tikz-cd}
\begin{document}
\begin{tikzcd}
F(X) \arrow[r, "\eta_X"] \arrow[d, "F(f)"'] & G(X) \arrow[d, "G(f)"] \\
F(Y) \arrow[r, "\eta_Y"'] & G(Y)
\end{tikzcd}
\end{document}
```
````

```tikz
\usepackage{tikz-cd}
\begin{document}
\begin{tikzcd}
F(X) \arrow[r, "\eta_X"] \arrow[d, "F(f)"'] & G(X) \arrow[d, "G(f)"] \\
F(Y) \arrow[r, "\eta_Y"'] & G(Y)
\end{tikzcd}
\end{document}
```

No LaTeX has to be installed. Each diagram is drawn in two versions, one for the dark theme with its colours turned round.

A drawing is kept in `.tikz-cache/` beside `site.config.ts` and made again only if its source changes. Commit that folder: the job that publishes your site is then faster by all the diagrams it need not draw.

## Mermaid

````markdown
```mermaid
flowchart LR
  notes --> engine --> site
```
````

```mermaid
flowchart LR
  notes --> engine --> site
```
