import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { ownPageFiles } from "../src/lib/route"

test("a site's own pages by their slugs", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pages-"))
  mkdirSync(path.join(dir, "src/pages/people"), { recursive: true })
  for (const file of ["index.astro", "people/index.astro", "people/[slug].astro", "people/data.ts"])
    writeFileSync(path.join(dir, "src/pages", file), "")
  assert.deepEqual([...ownPageFiles(dir).keys()], ["index", "people/[slug]", "people/index"])
  assert.equal(ownPageFiles(undefined).size, 0)
  assert.throws(() => ownPageFiles("/nowhere"), /there is no/)
})
