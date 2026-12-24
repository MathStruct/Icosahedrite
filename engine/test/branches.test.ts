import assert from "node:assert/strict"
import { test } from "node:test"
import { gateOf } from "../src/lib/publishedUrls"
import { onBranch } from "../src/lib/site"

test("a branch has its own address and keeps nothing that is for the site itself", () => {
  const options = {
    baseUrl: "mathstruct.org/S/",
    commentsEnabled: true,
    socialImages: true,
    cname: true,
  }
  assert.deepEqual(onBranch(options, "wip/a b"), {
    baseUrl: "mathstruct.org/S/b/wip-a-b",
    ...{ commentsEnabled: false, socialImages: false, cname: false },
  })
  assert.equal(gateOf({ GITHUB_ACTIONS: "true", SITE_BRANCH: "wip/a" }), "off")
})
