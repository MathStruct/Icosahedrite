/**
 * A published URL stays (C13). A build writes the list of what it publishes, `static/urls.json`; the
 * next one reads the list from the live site and stops if a URL would be gone without a redirect, or
 * if links by name have stopped working because a second file has got the name. So every site is
 * checked however it is deployed.
 */
import { readFileSync } from "node:fs"
import { isPublished } from "./brokenLinks"
import { unescapeHTML } from "./escape"
import { splitBaseUrl, type SiteConfig } from "./site"

export const urlList = "static/urls.json"

export type Gate = "fail" | "warn" | "off"

/**
 * What a build does about lost URLs. In GitHub's CI it fails if it is of the default branch or of a
 * pull request to it; another branch may lack what the default branch has published since, so there it
 * warns. A build elsewhere and one for another address (`SITE_BASEURL`, `SITE_BRANCH`) do not look.
 * `ICOSAHEDRITE_URLS` (`fail`, `warn`, `off`) decides otherwise.
 */
export function gateOf(env: NodeJS.ProcessEnv = process.env): Gate {
  const chosen = env.ICOSAHEDRITE_URLS
  if (chosen === "fail" || chosen === "warn" || chosen === "off") return chosen
  if (chosen) throw new Error(`ICOSAHEDRITE_URLS is ${chosen}, not fail, warn or off`)
  if (env.GITHUB_ACTIONS !== "true" || env.SITE_BASEURL || env.SITE_BRANCH) return "off"
  try {
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH ?? "", "utf8"))
    const branch = env.GITHUB_BASE_REF || env.GITHUB_REF_NAME
    return branch === event.repository.default_branch ? "fail" : "warn"
  } catch {
    return "warn"
  }
}

/** the list a build publishes: its files as written, without `static/`, which is the engine's */
export const urlsOf = (files: Iterable<string>): string[] =>
  [...files].filter((file) => !file.startsWith("static/")).sort()

export interface Previous {
  files: string[]
  /** whether it is the whole list, not the sitemap's notes alone */
  complete: boolean
}

/** the files behind the URLs of a sitemap */
export function filesOfSitemap(xml: string, base: string): string[] {
  return [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, loc]) => {
    const url = new URL(unescapeHTML(loc))
    const slug = decodeURIComponent(url.pathname).slice(base.length + 1)
    return (slug === "" || slug.endsWith("/") ? `${slug}index` : slug) + ".html"
  })
}

async function get(url: string): Promise<string | undefined> {
  for (let attempt = 1; ; attempt++) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) })
      if (answer.status === 404) return undefined
      if (!answer.ok) throw new Error(`${url} answers ${answer.status}`)
      return await answer.text()
    } catch (error) {
      if (attempt === 3) throw error
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }
}

/**
 * What the live site has: its list, or, if it was last built before there was one, the notes of its
 * sitemap. `undefined` if there is no site yet.
 */
export async function previousUrls(baseUrl: string): Promise<Previous | undefined> {
  const { origin, base } = splitBaseUrl(baseUrl)
  const list = await get(`${origin}${base}/${urlList}`)
  if (list !== undefined) return { files: JSON.parse(list) as string[], complete: true }
  const xml = await get(`${origin}${base}/sitemap.xml`)
  return xml === undefined ? undefined : { files: filesOfSitemap(xml, base), complete: false }
}

/** a note's link by a name that several files have */
export interface Ambiguous {
  file: string
  target: string
  slugs: readonly string[]
}

export interface Lost {
  /** URLs below the site's root that nothing answers any more */
  urls: string[]
  /** tag pages that are gone: with its last note a tag has none, so they are only reported */
  tags: string[]
  /** pages of symbols and source files that are gone, with the option `code`: a function that is renamed or that no
   * note names any more must not stop a build, so they are only reported */
  symbols: string[]
  /** files whose name another file has got, and the notes whose links by that name worked before */
  links: string[]
}

export function lostSince(
  previous: Previous,
  files: ReadonlySet<string>,
  ambiguous: readonly Ambiguous[],
  { addedPaths, removedPaths, code }: Pick<SiteConfig, "addedPaths" | "removedPaths" | "code">,
): Lost {
  const allowed = [...addedPaths, ...removedPaths]
  const gone = previous.files
    .map((file) => file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, ""))
    .filter((url) => !isPublished(url, files, allowed))
  const isSymbolPage = (url: string) => code !== undefined && /^(?:code|source)\//.test(url)
  const before = new Set(previous.files)
  const names = new Map<string, { slugs: readonly string[]; notes: string[] }>()
  for (const { file, target, slugs } of previous.complete ? ambiguous : []) {
    const name = names.get(target) ?? { slugs, notes: [] }
    name.notes.push(file)
    names.set(target, name)
  }
  const links = [...names.values()].flatMap(({ slugs, notes }) => {
    const known = slugs.filter((slug) => before.has(slug) || before.has(`${slug}.html`))
    const added = slugs.filter((slug) => !known.includes(slug))
    if (known.length !== 1 || !added.length) return []
    return [`${known[0]} shares its name with ${added.join(", ")}; linked in ${notes.join(", ")}`]
  })
  return {
    urls: gone.filter((url) => !url.startsWith("tags/") && !isSymbolPage(url)),
    symbols: gone.filter(isSymbolPage),
    tags: gone.filter((url) => url.startsWith("tags/")),
    links,
  }
}

const listed = (lines: string[], most = 30) =>
  lines
    .slice(0, most)
    .map((line) => `\n   ${line}`)
    .join("") + (lines.length > most ? `\n   and ${lines.length - most} more` : "")

/** what is lost and what to do about it; `undefined` if nothing is */
export function describeLost({ urls, links }: Lost): string | undefined {
  const parts: string[] = []
  if (urls.length)
    parts.push(
      `Published URLs that would be gone (${urls.length}):${listed(urls)}\n` +
        "If a note has moved, give it its old path as an alias (`aliases: [old/path]` in its " +
        "frontmatter), which redirects. If a URL is to go, name it in `removedPaths` in " +
        "site.config.ts (`old/` for a folder with all below it).",
    )
  if (links.length)
    parts.push(
      `Links by name that have stopped working, since two files have it:${listed(links)}\n` +
        "Write the path in the link, or give the new file another name.",
    )
  return parts.length ? parts.join("\n") : undefined
}
