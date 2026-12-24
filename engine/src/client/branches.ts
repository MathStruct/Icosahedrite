/** The choice in a preview's banner: the same page on another branch, or that branch's index. */
export {}

const banner = document.querySelector<HTMLElement>(".branch-banner")!
const select = banner.querySelector("select")!
const { home, page } = banner.dataset
const here = select.selectedOptions[0].text

const all = await fetch(`${home}/b/branches.json`)
  .then((answer) => (answer.ok ? answer.json() : []))
  .catch(() => [])
for (const { branch, path } of all as { branch: string; path: string }[]) {
  const option = [...select.options].find(({ text }) => text === branch) ?? new Option(branch)
  option.value = `/b/${path}`
  select.append(option)
}

select.addEventListener("change", async () => {
  const root = home + select.value
  const address = `${root}/${page!.replace(/(^|\/)index$/, "$1")}`
  const found = await fetch(address, { method: "HEAD" }).catch(() => undefined)
  location.href = (found?.ok ? address : `${root}/`) + (found?.ok ? location.hash : "")
})
// back from another branch, the browser would show that one's name
addEventListener("pageshow", () => {
  select.selectedIndex = [...select.options].findIndex(({ text }) => text === here)
})
