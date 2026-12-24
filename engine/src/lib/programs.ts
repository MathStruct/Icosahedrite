/**
 * The site's modules for program cards (F5, Q-SPEC-003 §8), `site/flashcards/<name>.ts`, each made
 * into one file that needs no other: `static/programs/<name>.<hash>.js`.
 */
import { existsSync } from "node:fs"
import { readdir } from "node:fs/promises"
import path from "node:path"
import { build } from "esbuild"
import { digest } from "./transformers/items"

export interface Program {
  /** the file's name without `.js` */
  file: string
  code: string
}
/** by the module's name */
export type Programs = ReadonlyMap<string, Program>

const isModule = (file: string) => /^[a-z0-9-]+\.[jt]s$/.test(file)

/** the modules' files; what they import may lie in folders beside them */
export async function programFiles(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return []
  return (await readdir(dir)).filter(isModule).sort()
}

export async function readPrograms(
  dir: string,
  warn: (message: string) => void,
): Promise<Programs> {
  const programs = new Map<string, Program>()
  for (const file of await programFiles(dir)) {
    const name = file.replace(/\.[jt]s$/, "")
    try {
      const { outputFiles, metafile } = await build({
        entryPoints: [path.join(dir, file)],
        ...{ bundle: true, minify: true, format: "esm", platform: "browser", target: "es2022" },
        ...{ charset: "utf8", write: false, metafile: true, outdir: "/", logLevel: "silent" },
        // its own settings, not those of a tsconfig.json somewhere above it
        tsconfigRaw: {},
      })
      const [output] = Object.values(metafile.outputs)
      if (!output.exports.includes("default")) throw new Error("it has no default export")
      const elsewhere = output.imports.filter(({ external }) => external).map((i) => i.path)
      if (elsewhere.length) throw new Error(`it would load ${elsewhere.join(", ")}`)
      if (outputFiles.length > 1) throw new Error("it imports what is no JavaScript")
      const code = outputFiles[0].text
      programs.set(name, { file: `${name}.${digest(code).slice(0, 8)}`, code })
    } catch (error) {
      warn(`flashcards/${file} is no program: ${(error as Error).message.trim()}`)
    }
  }
  return programs
}
