import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import ts from "typescript"
import { engineRoot } from "../src/lib/site"

const read = (file: string) => readFileSync(path.join(engineRoot, "..", file), "utf8")

/** the names of an interface's own fields */
function fieldsOf(name: string): string[] {
  const file = "engine/src/lib/site.ts"
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest)
  const found = source.statements.find(
    (s): s is ts.InterfaceDeclaration => ts.isInterfaceDeclaration(s) && s.name.text === name,
  )
  return found!.members.map((member) => member.name!.getText(source))
}

const firstCells = (file: string) =>
  [...read(file).matchAll(/^\| `(\w+)` \|/gm)].map(([, name]) => name).sort()

test("the documentation has every option of a site, and no other", () => {
  const options = [
    ...fieldsOf("Options"),
    ...fieldsOf("CodeOptions"),
    ...fieldsOf("ExampleOptions"),
  ]
  // the variables of the environment are in a table there too
  const documented = firstCells("vault/Documentation/Site Options.md").filter(
    (name) => !/^[A-Z]/.test(name),
  )
  assert.deepEqual(documented, options.sort())
})

test("the documentation has every colour of a site", () => {
  const documented = firstCells("vault/Documentation/Colours, Fonts and Own Pages.md")
  assert.deepEqual(documented, fieldsOf("Colors").sort())
})
