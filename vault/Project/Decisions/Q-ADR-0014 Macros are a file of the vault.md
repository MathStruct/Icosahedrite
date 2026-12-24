#design

> **Status: accepted (2026-12-24, Daniel; proposed by Claude).** Related: [[Backlog C Site Improvements]] (C3, C5, C21), [[Q-ADR-0009 Theorems are callouts with an id]].

## Context

A macro holds within one note today. A notation used on many notes is written out in each, and a reader who does not know a symbol has nothing to follow.

## Options

1. **Where:** in `site.config.ts`; a file in the site's folder; a file in the vault.
2. **What a symbol stands for:** a second file that lists symbols; a comment behind the macro; finding symbols by scanning formulas, which is wrong as soon as $F$ is a functor here and a field there.
3. **What a reader sees:** a link at the first use; at each use; only a list.

## Decision

Built this way:

1. `macros.tex` in the vault's root, with `\newcommand`, `\renewcommand`, `\providecommand` and `\DeclareMathOperator`, for KaTeX and MathJax; `macros.typ`, with `#let`, for Typst. The vault, because an editor needs them too. A line that cannot be read is reported.
2. The comment behind a macro says what it stands for. The first link in it is the definition:

   ```latex
   \newcommand{\Cat}{\mathcal{C}}       % [[Category|a category]]
   \newcommand{\Hom}[2]{\Cat(#1, #2)}   % [[Hom Functor|the morphisms]] from one object to another
   \DeclareMathOperator*{\colim}{colim} % [[Colimit|the colimit]] of a diagram
   ```

3. Each use of such a macro leads to its definition, and looks like any other formula until the mouse is on it. It is no link in the graph or the backlinks. A macro that is a sum, or contains a relation among other things, is not a link, since that would change how it is set.
4. `notation: true` in a note's frontmatter ends it with a list of the notation it uses, `notation: all` lists all of the vault's.

KaTeX's formulas are hidden from screen readers and keyboards may not lead into them, so the links in them are for the mouse and for touch; the list serves everyone.

## Consequences

- A note that defines a macro of the same name needs `\renewcommand`.
- Links to definitions exist with KaTeX only; no site uses MathJax, and Typst's formulas have the macros without the links.
- One file for all sites is not there: a site would need another's file at build time. A copy does it until two sites want the same notation.
