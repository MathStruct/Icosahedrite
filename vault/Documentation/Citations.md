---
description: A bibliography for the whole site, citations in the text, and references at the end of each note.
---

Put a `bibliography.bib` (BibTeX) or `bibliography.yaml` (Hayagriva, Typst's format) into the notes' folder. A file elsewhere is named by the option `bibliography: ["../paper/refs.bib"]`.

## How to cite

By a work's key, as Pandoc does:

```markdown
Universal arrows are everywhere [@maclane1998, §III.1].
@maclane1998 [p. vii] names the slogan.
Adjoints came later than functors [-@maclane1998].
```

Universal arrows are everywhere [@maclane1998, §III.1].
@maclane1998 [p. vii] names the slogan.
Adjoints came later than functors [-@maclane1998].

| written | reads |
|---|---|
| `[@key]` | (Author Year) |
| `[@key, §3; @other]` | two works, the first with a place in it |
| `@key` in a sentence | Author (Year) |
| `@key [§3]` | Author (Year, §3) |
| `[-@key]` | the year alone |

A note that cites ends with its references, as this one does. Works that would read alike get letters, the same ones on the whole site.

## A page of all works

A note with `bibliography: all` in its frontmatter lists every work, and at each the notes that cite it. The key is an id there, so if the note is called *Bibliography*, `[[Bibliography#^key]]` leads to one work.

## Limits

There is one style, author and year. An unknown key in `[@key]` stays as it is written, and the build lists it; `@name` in a sentence is a citation only if the bibliography has it. BibTeX's `crossref` is not followed.
