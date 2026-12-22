// What is particular to the LenticulumLM theory vault; everything the MathStruct sites share is in
// the engine (https://github.com/MathStruct/Icosahedrite, whose engine/src/lib/site.ts documents the
// options).
//
// docs/site/build.sh stages the vault and builds it with this file; see docs/site/README.md.
// Deployed as the front page of the site (docs/site/deploy_vault.sh); the Documenter site is
// under api/.
export default {
  pageTitle: "LenticulumLM — theory vault",
  pageTitleSuffix: " · LenticulumLM",
  locale: "en-GB",
  // A preview build (docs/make.jl off `master`) replaces this with …/preview. The custom
  // domain, not mathstruct.github.io: that redirects here, and giscus loads its theme
  // stylesheet from this URL, which a redirect (without a CORS header) would block.
  baseUrl: process.env.VAULT_BASEURL || "mathstruct.org/LenticulumLM",
  // Prompts/ holds the authoring prompts, not vault content
  ignorePatterns: ["templates", "Prompts"],
  // build.sh sets each staged file's date from git (git_dates.py), so the filesystem date is
  // the source's last change
  dateSources: ["frontmatter", "filesystem"],
  rss: false,
  footerLinks: {
    // set by docs/make.jl through docs/site/build.sh
    "API documentation":
      process.env.VAULT_API_URL ?? "https://mathstruct.org/LenticulumLM/api/dev/",
    GitHub: "https://github.com/MathStruct/LenticulumLM",
  },
  // a giscus comment thread on every page (GitHub Discussions, category Announcements); a single
  // note opts out with `comments: false` in its frontmatter
  comments: {
    repo: "MathStruct/LenticulumLM",
    repoId: "R_kgDOVHrm6w",
    category: "Announcements",
    categoryId: "DIC_kwDOVHrm684DJXDI",
  },
}
