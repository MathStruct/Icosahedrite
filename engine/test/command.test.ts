import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { engineRoot, readSite, siteFilesFromEnv } from "../src/lib/site"

const dir = mkdtempSync(path.join(tmpdir(), "command-"))
// else tsx reads a .ts file there as CommonJS
writeFileSync(path.join(dir, "package.json"), '{ "type": "module" }')
const run = (...args: string[]) => {
  const command = path.join(engineRoot, "bin/icosahedrite.mjs")
  const { status, stdout, stderr } = spawnSync(process.execPath, [command, ...args], {
    cwd: dir,
    encoding: "utf8",
  })
  return { status, stdout, stderr }
}

test("a new site can be read, and is not begun twice", async () => {
  assert.equal(run("new", "mine", "--title", 'Ada\'s "notes"').status, 0)
  const site = await readSite(siteFilesFromEnv({ ICOSAHEDRITE_SITE: path.join(dir, "mine") }))
  assert.equal(site.pageTitle, 'Ada\'s "notes"')
  assert.equal(site.vault, path.join(dir, "mine/notes"))
  assert.ok(existsSync(path.join(site.vault, "index.md")))
  assert.match(run("new", "mine").stderr, /exists already/)
})

test("a new site beside notes leaves them as they are", () => {
  mkdirSync(path.join(dir, "old/notes"), { recursive: true })
  writeFileSync(path.join(dir, "old/notes/mine.md"), "mine")
  assert.equal(run("new", "old").status, 0)
  assert.equal(readFileSync(path.join(dir, "old/notes/mine.md"), "utf8"), "mine")
  assert.ok(!existsSync(path.join(dir, "old/notes/index.md")))
})

test("mistakes are named, without a stack", () => {
  run("new", "site")
  for (const [args, message] of [
    [["bild"], /there is no command bild/],
    [["build", "nowhere"], /site\.config\.ts does not exist/],
    [["build", "site", "--port", "1"], /build has no option --port/],
    [["build", "site", "--fast"], /--fast/],
    [["build", "site", "--vault", "none"], /there is no folder .*none/],
    [["dev", "site", "--port", "x"], /is not a number/],
    [["new"], /needs the folder/],
  ] as const) {
    const { status, stderr } = run(...args)
    assert.equal(status, 1, args.join(" "))
    assert.match(stderr, message)
    assert.doesNotMatch(stderr, /\n\s+at /)
  }
})

test("a folder with the site or its notes in it is never emptied", () => {
  run("new", "kept")
  for (const out of ["kept", ".", "kept/notes"])
    assert.match(run("build", "kept", "--vault", "kept/notes", "--out", out).stderr, /emptied/)
  assert.ok(existsSync(path.join(dir, "kept/notes/index.md")))
})

test("the site's folder is not its own vault", async () => {
  const site = path.join(dir, "self")
  mkdirSync(site)
  const config = path.join(site, "site.config.mjs")
  const options = { baseUrl: "example.org", pageTitle: "Mine", vault: "." }
  writeFileSync(config, `export default ${JSON.stringify(options)}`)
  await assert.rejects(readSite({ dir: site, config }), /vault is a folder of its own/)
})
