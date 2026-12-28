/**
 * The pages of the source files that the site links to (E14, Q-ADR-0026), `source/<path>`: the file
 * with its lines numbered and highlighted, each with an id, `#l42`. They are no notes: they are not in
 * the search, the graph, the explorer, the feeds or the sitemap.
 *
 * A token has a class for its colour, not a style: a file is a quarter of the size so.
 */
import { bundledLanguages, codeToTokensWithThemes, type BundledLanguage } from "shiki"
import { escapeHTML } from "./escape"
import { slugifyFilePath } from "./path"
import { readable } from "./transformers/codeContrast"

export interface SourcePage {
  slug: string
  /** its path in the repository */
  file: string
  text: string
  /** the file in the repository, at the commit the site was built from */
  href: string
}

const languages: Record<string, string> = {
  jl: "julia",
  lean: "lean",
  hs: "haskell",
  py: "python",
  rs: "rust",
  ts: "typescript",
}
/** Shiki's name for the language of a file, `""` if it has none */
export function languageOf(file: string): string {
  const ending = file.match(/\.(\w+)$/)?.[1].toLowerCase() ?? ""
  return languages[ending] ?? (ending in bundledLanguages ? ending : "")
}

/** the slug of a file's page; none if its address would be that of a file or cannot be written */
export const sourceSlug = (file: string): string | undefined =>
  /[#?%&]|\.(?:md|html?|png|jpe?g|gif|svg|webp|avif|pdf|zip|csv|txt|mp4|webm|xml|json)$/i.test(file)
    ? undefined
    : slugifyFilePath(`source/${file}`)

/** the text of both themes that needs no colour of its own */
const plain = "#24292E#E1E4E8"

/** the file as HTML */
export async function sourceHtml({ file, text }: Pick<SourcePage, "file" | "text">) {
  const code = text.replace(/\r\n/g, "\n").replace(/\n$/, "")
  const lang = languageOf(file)
  const lines = lang
    ? await codeToTokensWithThemes(code, {
        lang: lang as BundledLanguage,
        themes: { light: "github-light", dark: "github-dark" },
      })
    : code.split("\n").map((content) => [{ content, variants: undefined }])
  const colours = new Map<string, string>()
  const html = lines.map((tokens, i) => {
    const parts: { name: string; content: string }[] = []
    for (const { content, variants } of tokens) {
      const [light, dark] = [variants?.light.color, variants?.dark.color]
      let name = ""
      if (light && dark && content.trim() && `${light}${dark}`.toUpperCase() !== plain) {
        // the same colours have the same name on every page, as one can be shown beside another
        name = `s${light.slice(1)}${dark.slice(1)}`
        colours.set(name, `light-dark(${readable("light", light)},${readable("dark", dark)})`)
      }
      const last = parts.at(-1)
      if (last && (last.name === name || !content.trim())) last.content += content
      else parts.push({ name, content })
    }
    const line = parts
      .map(({ name, content }) =>
        name ? `<b class="${name}">${escapeHTML(content)}</b>` : escapeHTML(content),
      )
      .join("")
    return `<span data-line id="l${i + 1}">${line}</span>`
  })
  const style = [...colours].map(([name, colour]) => `.${name}{color:${colour}}`).join("")
  return (
    (style && `<style>${style}</style>`) +
    `<pre class="source"><code data-language="${lang || "text"}" ` +
    `data-line-numbers-max-digits="${String(lines.length).length}">${html.join("\n")}</code></pre>`
  )
}
