/**
 * Translations of single pages (`Note.zh.md` beside `Note.md`, Q-SPEC-001 §4.2), ported from
 * Quartz's `Translations` (`quartz/plugins/transformers/translations.ts`): an original learns
 * its translations, a translation its original and language, and a link in a translation goes
 * to the translation of its target where there is one. Runs after `links.ts`, whose `data-slug`
 * it reads.
 */
import type { Root as Hast } from "hast"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { simplifySlug, slugifyFilePath, translationLanguages, translationOf } from "../path"

/** what the language switch calls the languages */
export const translationLabels: Record<string, string> = { zh: "中文" }
/** the locale of a translation's page */
export const translationLocales: Record<string, string> = { zh: "zh-CN" }
export const originalLanguage = { lang: "en", label: "English" }

export function rehypeTranslations(slugs: ReadonlySet<string>, base: string) {
  return () => (tree: Hast, file: VFile) => {
    const slug = file.data.slug!
    const stem = file.data.relativePath!.replace(/\.md$/, "")
    const lang = translationOf(stem)

    if (!lang) {
      const translations: Record<string, string> = {}
      for (const l of translationLanguages) {
        if (slugs.has(`${slug}-${l}`)) translations[l] = `${slug}-${l}`
      }
      if (Object.keys(translations).length > 0) file.data.translations = translations
      return
    }

    const original = slugifyFilePath(`${stem.slice(0, -lang.length - 1)}.md`)
    file.data.translation = { lang, original: slugs.has(original) ? original : undefined }
    const fm = file.data.frontmatter
    if (fm) {
      fm.lang ??= lang
      // the default title is the file's name, `Note.zh`
      const fileStem = stem.split("/").at(-1)
      if (fm.title === fileStem) fm.title = fm.title.slice(0, -lang.length - 1)
    }

    const links = new Set(file.data.links ?? [])
    visit(tree, "element", (node) => {
      if (node.tagName !== "a") return
      const target = node.properties?.["data-slug"]
      if (typeof target !== "string") return
      const translated = `${target}-${lang}`
      if (!slugs.has(translated)) return
      const href = String(node.properties.href ?? "")
      const anchor = href.includes("#") ? href.slice(href.indexOf("#")) : ""
      const url = `${base}/${simplifySlug(translated).replace(/^\/$/, "")}`
      links.delete(href.split("#")[0])
      links.add(url)
      node.properties.href = url + anchor
      node.properties["data-slug"] = translated
    })
    file.data.links = [...links]
  }
}
