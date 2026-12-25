/**
 * Code that is run when the site is built, with what it gives shown below it (E7, Q-ADR-0019):
 *
 *     ```julia @example chain
 *     x = 2   # hide
 *     x + 1
 *     ```
 *
 * The blocks of a note with the same name run one after another in one session; one without a name
 * has a session of its own. `alt="…"` after it says what a picture shows. A line that ends in `# hide` is run and not shown. What a session gives
 * is kept in the site's `.example-cache/` (committed), with a digest of all that it depends on: its
 * blocks, the command, and the files the site names. While that is the same nothing is run, and no
 * Julia is needed; a result that does not fit it any more is never shown.
 */
import { spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { globby } from "globby"
import type { Code, Html, Parent, Root } from "mdast"
import { visit } from "unist-util-visit"
import type { VFile } from "vfile"
import { engineRoot, type ExampleOptions } from "../site"
import { useFeature } from "./data"

export interface ExampleContext {
  cacheDir: string
  /** as the site's option `examples`, each `dir` absolute */
  languages: Record<string, ExampleOptions & { dir: string }>
}

/** what one block gave */
export interface Result {
  /** what it printed */
  out?: string
  /** its last value, as text or as a picture */
  text?: string
  svg?: string
  error?: string
}

/** the languages with a program that runs them, which gets a folder of numbered blocks */
export const runners: Record<string, { file: string; extension: string; command: string[] }> = {
  julia: {
    file: path.join(engineRoot, "src/lib/examples/run.jl"),
    extension: "jl",
    command: ["julia"],
  },
}

const minutes = 10

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

/** the name in `@example name`: `""` without one, undefined if the block is no example */
export function exampleName(meta: string | null | undefined): string | undefined {
  const found = /(?:^|\s)@example(?:\s+([\w-]+))?(?=\s|$)/.exec(meta ?? "")
  return found ? (found[1] ?? "") : undefined
}

/** a block without the lines that are only run */
export const shown = (code: string) =>
  code
    .split("\n")
    .filter((line) => !/#\s*hide\s*$/.test(line))
    .join("\n")
    .replace(/^\n+|\s+$/g, "")

/** of the files the examples of a language depend on: read once for a build */
async function digestOf(options: ExampleContext["languages"][string]): Promise<string> {
  const hash = createHash("sha256")
  for (const file of (await globby(options.depends ?? [], { cwd: options.dir })).sort()) {
    hash.update(`${file}\0`)
    hash.update(await readFile(path.join(options.dir, file)))
    hash.update("\0")
  }
  return hash.digest("hex")
}

/** runs `blocks` in one session; those after one that fails have no result */
async function run(
  language: string,
  blocks: string[],
  { command, dir }: ExampleContext["languages"][string],
): Promise<Result[]> {
  const { file, extension, command: usual } = runners[language]
  const work = await mkdtemp(path.join(tmpdir(), "example-"))
  try {
    for (const [i, code] of blocks.entries())
      await writeFile(path.join(work, `${i + 1}.${extension}`), code)
    const [program, ...args] = command ?? usual
    const problem = await new Promise<string>((resolve) => {
      const child = spawn(program, [...args, file, work], {
        cwd: dir,
        stdio: ["ignore", "ignore", "pipe"],
        timeout: minutes * 60_000,
      })
      let said = ""
      child.stderr.on("data", (chunk) => (said = (said + chunk).slice(-2000)))
      child.on("error", (error) => resolve(error.message))
      child.on("close", (status, signal) =>
        resolve(
          status === 0
            ? ""
            : signal
              ? `${program} was stopped (${signal}; it may take ${minutes} minutes)`
              : `${program} ended with ${status}: ${said.trim()}`,
        ),
      )
    })
    if (problem) throw new Error(problem)
    const read = (i: number, kind: string) => {
      const from = path.join(work, `${i + 1}.${kind}`)
      return existsSync(from) ? readFileSync(from, "utf8").trimEnd() || undefined : undefined
    }
    return blocks.map((_, i) => ({
      out: read(i, "out"),
      text: read(i, "txt"),
      svg: read(i, "svg"),
      error: read(i, "err"),
    }))
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

/** a picture as an `<img>`: its ids and styles stay its own */
const picture = (svg: string, alt: string) =>
  `<img class="example-picture" alt="${escape(alt).replace(/"/g, "&quot;")}" src="data:image/svg+xml,${encodeURIComponent(svg)}">`

function html({ out, text, svg, error }: Result, alt: string): string {
  const parts = [
    out && `<pre class="example-output"><code>${escape(out)}</code></pre>`,
    text && `<pre class="example-output"><code>${escape(text)}</code></pre>`,
    svg && picture(svg, alt),
    error && `<pre class="example-output example-error"><code>${escape(error)}</code></pre>`,
  ]
  return parts.filter(Boolean).join("")
}

export function remarkExamples(ctx: ExampleContext) {
  const digests = new Map<string, Promise<string>>()
  return () => async (tree: Root, file: VFile) => {
    const sessions = new Map<string, { language: string; nodes: [Code, Parent][] }>()
    visit(tree, "code", (node, _, parent) => {
      const name = exampleName(node.meta)
      if (name === undefined || !parent) return
      const language = node.lang ?? ""
      if (!Object.hasOwn(ctx.languages, language)) {
        file.message(`an example in ${language || "no language"} is not run: see \`examples\``)
        return
      }
      const key = language + (name ? `-${name}` : `.${sessions.size + 1}`)
      const session = sessions.get(key) ?? { language, nodes: [] }
      session.nodes.push([node, parent])
      sessions.set(key, session)
    })

    for (const [name, { language, nodes }] of sessions) {
      const options = ctx.languages[language]
      const blocks = nodes.map(([node]) => node.value)
      if (!digests.has(language)) digests.set(language, digestOf(options))
      const key = createHash("sha256")
        .update(JSON.stringify([blocks, options.command, await digests.get(language)]))
        .update(readFileSync(runners[language].file))
        .digest("hex")
      const cached = path.join(
        ctx.cacheDir,
        (file.data.relativePath ?? "note").replace(/\.md$/, ""),
        `${name}.json`,
      )
      let results: Result[] | undefined
      if (existsSync(cached)) {
        const kept = JSON.parse(await readFile(cached, "utf8"))
        if (kept.key === key) results = kept.results
      }
      if (!results) {
        try {
          results = await run(language, blocks, options)
          const failed = results.findIndex(({ error }) => error)
          if (failed >= 0)
            file.message(`the example ${name} fails: ${results[failed].error!.split("\n")[0]}`)
          else {
            await mkdir(path.dirname(cached), { recursive: true })
            await writeFile(cached, JSON.stringify({ key, results }, null, 1) + "\n")
          }
        } catch (error) {
          file.message(`the example ${name} is not run: ${(error as Error).message}`)
          results = []
        }
      }
      for (const [i, [node, parent]] of nodes.entries()) {
        const alt = /(?:^|\s)alt="([^"]*)"/.exec(node.meta ?? "")?.[1] ?? ""
        node.meta = null
        node.value = shown(node.value)
        const result = html(results[i] ?? {}, alt)
        const after: Html[] = result ? [{ type: "html", value: result }] : []
        if (after.length) useFeature(file.data, "code")
        const place = parent.children.indexOf(node)
        parent.children.splice(place, 1, ...(node.value ? [node] : []), ...(after as any[]))
      }
    }
  }
}
