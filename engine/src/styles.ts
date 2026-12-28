/** the stylesheets of the features a page may use (Q-SPEC-001 §6), which items name too */
import katexCss from "katex/dist/katex.min.css?url"
import cardsCss from "./styles/cards.css?url"
import calloutsCss from "./styles/callouts.css?url"
import codeCss from "./styles/code.css?url"
import mathCss from "./styles/math.css?url"
import mermaidCss from "./styles/mermaid.css?url"
import programsCss from "./styles/programs.css?url"
import referencesCss from "./styles/references.css?url"
import sourceCss from "./styles/source.css?url"
import tabsCss from "./styles/tabs.css?url"
import theoremsCss from "./styles/theorems.css?url"
import tikzCss from "./styles/tikz.css?url"
import tikzFontCss from "./styles/tikz-fonts/fonts.css?url"

export const stylesheets: Record<string, string[]> = {
  katex: [katexCss, mathCss],
  mathjax: [mathCss],
  typst: [mathCss],
  tikz: [tikzFontCss, tikzCss],
  code: [codeCss],
  highlighting: [codeCss],
  source: [codeCss, sourceCss],
  mermaid: [mermaidCss],
  tabs: [tabsCss],
  callouts: [calloutsCss],
  cards: [cardsCss],
  programs: [programsCss],
  theorems: [theoremsCss],
  references: [referencesCss],
}
