// What is particular to the wiki; everything the MathStruct sites share is in the engine
// (https://github.com/MathStruct/Icosahedrite, whose engine/src/lib/site.ts documents the options).
export default {
  pageTitle: "Category Theory Wiki",
  baseUrl: "mathstruct.org/CategoryTheory-ML-Wiki",
  ignorePatterns: ["templates"],
  footerLinks: {
    GitHub: "https://github.com/MathStruct/CategoryTheory-ML-Wiki",
    MathStruct: "https://mathstruct.org/",
  },
  // a giscus comment thread on every page (GitHub Discussions, category Announcements)
  comments: {
    repo: "MathStruct/CategoryTheory-ML-Wiki",
    repoId: "R_kgDOUX_6Ew",
    category: "Announcements",
    categoryId: "DIC_kwDOUX_6E84DJXC2",
  },
}
