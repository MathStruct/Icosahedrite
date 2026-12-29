/** The languages a page offers (`components/LanguageSwitch.astro`). */
import { stringsFor } from "./strings"

export interface LanguageChoice {
  lang: string
  label: string
  /** the page in this language, or the original where there is none */
  slug: string
  current: boolean
  /** in this language, that the page is not translated into it */
  missing?: string
}

/**
 * The languages the site offers on every note (`languages`), in its order, and those of the page.
 * Empty if there is nothing to choose.
 */
export function languageChoices(
  page: {
    slug: string
    translation?: { lang: string; original?: string }
    /** the translations by language, on a translation too */
    translations?: Record<string, string>
  },
  { locale, languages }: { locale: string; languages: readonly string[] },
): LanguageChoice[] {
  const { slug, translation, translations = {} } = page
  // a translation without its original stands alone
  if (translation && !translation.original) return []
  const original = translation?.original ?? slug
  const own = locale.split("-")[0]
  const pages: Record<string, string> = { ...translations, [own]: original }
  const offered = new Set([...(languages.length ? languages : [own]), ...Object.keys(pages)])
  if (offered.size < 2) return []
  return [...offered].map((lang) => {
    const { languageName, notTranslated } = stringsFor(lang)
    return {
      lang,
      label: languageName,
      slug: pages[lang] ?? original,
      current: lang === (translation?.lang ?? own),
      missing: pages[lang] ? undefined : notTranslated,
    }
  })
}
