// What is particular to the organisation site; everything the MathStruct sites share is in the
// engine (https://github.com/MathStruct/Icosahedrite, whose engine/src/lib/site.ts documents the
// options).
export default {
  pageTitle: "MathStruct",
  baseUrl: "mathstruct.org",
  // Obsidian note templates (e.g. the blog post template), not pages
  ignorePatterns: ["templates"],
  // this site owns the custom domain: write the CNAME file, so a deploy that replaces the whole
  // published site keeps it
  cname: true,
  // blog posts are listed and dated by when they were published
  defaultDateType: "created",
  // notes may mix Typst and LaTeX: each formula is tried with Typst first, anything Typst
  // rejects falls through to KaTeX. Pin a page with `math: typst` or `math: latex`.
  math: ["typst", "katex"],
  // bylines link to the people pages of this very site
  peoplePages: "people/",
  footerLinks: {
    GitHub: "https://github.com/MathStruct",
    "Lenticulum.jl": "https://mathstruct.org/Lenticulum.jl/",
    Sophia: "https://mathstruct.org/Sophia/",
    Moonkale: "https://mathstruct.org/Moonkale/",
    "Category Theory & ML Wiki": "https://mathstruct.org/CategoryTheory-ML-Wiki/",
  },
  // a comment thread under every page, stored in this repository's Discussions
  comments: {
    repo: "MathStruct/MathStruct.github.io",
    repoId: "R_kgDOUZNu4A",
    category: "Announcements",
    categoryId: "DIC_kwDOUZNu4M4DJQY5",
  },
}
