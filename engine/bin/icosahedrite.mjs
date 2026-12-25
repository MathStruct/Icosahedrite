#!/usr/bin/env node
/**
 * The command: `build` and `dev` for a folder with a `site.config.ts`, `new` for such a folder.
 * `mathstruct/site.sh` builds the MathStruct sites with it. It tells `astro.config.ts` where the
 * files are by the environment (`siteFilesFromEnv` in `src/lib/site.ts`).
 */
import { spawn } from "node:child_process"
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

const usage = `icosahedrite build [DIR]    build the site of DIR (default: here) to DIR/public
icosahedrite dev [DIR]      serve it on this computer, and show a note again when it changes
icosahedrite new DIR        begin a site in DIR

DIR has a site.config.ts, which names the folder of the notes (vault, default "notes").

  --out DIR      build: another folder for the site; what is in it goes
  --vault DIR    build, dev: another folder of notes
  --port N       dev: default 8080
  --title TEXT   new: default "My notes"
`

/** a mistake of the person who types, which needs no stack */
class Mistake extends Error {}

const engine = path.resolve(fileURLToPath(import.meta.url), "../..")
const isWithin = (folder, file) => {
  const relative = path.relative(folder, file)
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
}

function astro(args, env) {
  const root = path.join(engine, "node_modules/astro")
  const at = existsSync(root)
    ? root
    : path.dirname(fileURLToPath(import.meta.resolve("astro/package.json")))
  const { bin } = JSON.parse(readFileSync(path.join(at, "package.json"), "utf8"))
  const child = spawn(process.execPath, [path.join(at, bin.astro), ...args], {
    cwd: engine,
    stdio: "inherit",
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", ...env },
  })
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => child.kill(signal))
  return new Promise((resolve, reject) => {
    child.on("error", reject)
    child.on("exit", (code, signal) => resolve(code ?? (signal ? 1 : 0)))
  })
}

/** the variables that say where a site's files are */
function siteEnv(dir, vault) {
  const site = path.resolve(dir)
  const config = path.join(site, "site.config.ts")
  if (!existsSync(config))
    throw new Mistake(`${config} does not exist. "icosahedrite new DIR" begins a site`)
  if (vault !== undefined && !existsSync(vault))
    throw new Mistake(`there is no folder ${path.resolve(vault)}`)
  return {
    ICOSAHEDRITE_SITE: site,
    ICOSAHEDRITE_CONFIG: config,
    ...(vault !== undefined && { ICOSAHEDRITE_VAULT: path.resolve(vault) }),
  }
}

async function build(dir, { out, vault }) {
  const env = siteEnv(dir, vault)
  const to = path.resolve(out ?? path.join(dir, "public"))
  // Astro empties it first
  for (const kept of [env.ICOSAHEDRITE_SITE, env.ICOSAHEDRITE_VAULT, engine, process.cwd()])
    if (kept && isWithin(to, kept))
      throw new Mistake(`--out ${to} would be emptied, and ${kept} is in it`)
  const code = await astro(["build"], { ...env, ICOSAHEDRITE_OUT: to })
  if (code) return code
  // KaTeX renders a bad formula as red text rather than failing; say where
  const bad = readdirSync(to, { recursive: true }).filter(
    (file) =>
      file.endsWith(".html") &&
      readFileSync(path.join(to, file), "utf8").includes('class="katex-error"'),
  )
  if (bad.length) console.log(["!! KaTeX parse errors in:", ...bad.sort()].join("\n   "))
  return 0
}

const dev = (dir, { port = "8080", vault }) => {
  if (!/^\d+$/.test(port)) throw new Mistake(`--port ${port} is not a number`)
  // (--ignore-lock keeps it in the foreground, also when a coding agent runs it)
  return astro(["dev", "--port", port, "--ignore-lock"], siteEnv(dir, vault))
}

/** what is there already stays */
function begin(dir, { title = "My notes" }) {
  const config = path.join(dir, "site.config.ts")
  if (existsSync(config)) throw new Mistake(`${config} exists already`)
  mkdirSync(dir, { recursive: true })
  if (!existsSync(path.join(dir, "notes")))
    cpSync(path.join(engine, "template/notes"), path.join(dir, "notes"), { recursive: true })
  if (!existsSync(path.join(dir, ".gitignore")))
    writeFileSync(path.join(dir, ".gitignore"), "public/\n")
  writeFileSync(
    config,
    `// every option: https://github.com/MathStruct/Icosahedrite/blob/main/engine/src/lib/site.ts
export default {
  pageTitle: ${JSON.stringify(title)},
  // where the site will be, without https://, e.g. "me.github.io/notes"
  baseUrl: "example.org",
  // the folder of the notes, from here
  vault: "notes",
}
`,
  )
  console.log(`${dir} has a site.config.ts and notes/. Next: icosahedrite dev ${dir}`)
  return 0
}

const commands = {
  build: { run: build, options: ["out", "vault"] },
  dev: { run: dev, options: ["port", "vault"] },
  new: { run: begin, options: ["title"] },
}

async function main() {
  const names = [...new Set(Object.values(commands).flatMap(({ options }) => options))]
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ...Object.fromEntries(names.map((name) => [name, { type: "string" }])),
      help: { type: "boolean", short: "h" },
    },
  })
  const [name, dir, ...more] = positionals
  if (values.help || !name) {
    console.log(usage)
    return values.help ? 0 : 1
  }
  if (!Object.hasOwn(commands, name)) throw new Mistake(`there is no command ${name}\n\n${usage}`)
  const { run, options } = commands[name]
  const other = Object.keys(values).find((option) => !options.includes(option))
  if (other) throw new Mistake(`${name} has no option --${other}`)
  if (more.length) throw new Mistake(`${name} takes one folder, not also ${more.join(", ")}`)
  if (name === "new" && !dir) throw new Mistake("new needs the folder to begin the site in")
  return run(dir ?? ".", values)
}

const [major, minor] = process.versions.node.split(".").map(Number)
try {
  // site.config.ts is TypeScript, which Node reads itself since then
  if (major < 22 || (major === 22 && minor < 18))
    throw new Mistake(`Node 22.18 or newer is needed, this is ${process.version}`)
  process.exitCode = await main()
} catch (error) {
  if (!(error instanceof Mistake) && !String(error.code).startsWith("ERR_PARSE_ARGS")) throw error
  console.error(`icosahedrite: ${error.message}`)
  process.exitCode = 1
}
