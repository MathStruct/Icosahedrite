// This repository's own site: vault/, built with the engine beside it (engine/). The options are
// those of `Options` in engine/src/lib/site.ts.
export default {
  // site.sh gives it to every site; `npm run build` in engine/ does not
  extends: ["../mathstruct/preset.ts"],
  pageTitle: "icosahedrite",
  baseUrl: "mathstruct.org/Icosahedrite",
  ignorePatterns: ["templates"],
  panes: true,
  footerLinks: {
    GitHub: "https://github.com/MathStruct/Icosahedrite",
    MathStruct: "https://mathstruct.org/",
  },
}
