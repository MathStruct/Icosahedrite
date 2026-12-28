// What the MathStruct sites have in common, over the engine's defaults and under a site's own
// options (Q-ADR-0020). `site.sh` gives it to every site it builds; static/ beside this file holds
// their icon and the picture of a shared page.
import type { Options } from "../engine/src/lib/site"

const wordmark = { label: "MathStruct", href: "https://mathstruct.org/" }

export default {
  peoplePages: "https://mathstruct.org/people/",
  // outlines of Liberation Serif and Noto Music (SIL OFL 1.1)
  wordmarks: {
    integral: { ...wordmark, image: "wordmark.svg", size: [71, 17], titleSize: [125, 30] },
    clef: { ...wordmark, image: "wordmark-clef.svg", size: [73, 18.8] },
  },
  wordmark: "integral",
  // other pages beside the one that is read (Q-ADR-0025)
  panes: true,
  // the sites whose search index is that of this engine
  searchSites: [
    { name: "MathStruct", url: "mathstruct.org" },
    { name: "CT-ML Wiki", url: "mathstruct.org/CategoryTheory-ML-Wiki" },
    { name: "Lenticulum.jl", url: "mathstruct.org/Lenticulum.jl" },
    { name: "LenticulumLM", url: "mathstruct.org/LenticulumLM" },
    { name: "Sophia", url: "mathstruct.org/Sophia" },
    { name: "Moonkale", url: "mathstruct.org/Moonkale" },
    { name: "FiniteFields", url: "mathstruct.org/FiniteFields" },
  ],
} satisfies Partial<Options>
