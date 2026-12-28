/** A line between two columns that the mouse, a finger or the arrow keys move. */

/**
 * `side` is the window's edge that the column stands at. Its width, in percent of the window, is
 * the property `--<name>` of the page and is kept under `key`; a double click forgets it.
 */
export function movable(
  line: HTMLElement,
  { side, name, key, range }: { side: string; name: string; key: string; range: number[] },
) {
  const root = document.documentElement
  const place = (share: number) => {
    const now = Math.round(Math.max(range[0], Math.min(range[1], share)) * 10) / 10
    root.style.setProperty(`--${name}`, `${now}vw`)
    line.ariaValueNow = String(now)
    return now
  }
  const keep = (share: number) => localStorage.setItem(key, String(place(share)))
  /** the column's own edge: a page narrower than the window stands in its middle */
  const shareTo = (x: number) => {
    const { left, right } = line.parentElement!.getBoundingClientRect()
    return ((side === "left" ? x - left : right - x) / innerWidth) * 100
  }
  const measured = () => (line.parentElement!.offsetWidth / innerWidth) * 100

  const kept = Number(localStorage.getItem(key))
  if (kept) place(kept)
  else line.ariaValueNow = String(Math.round(measured()))

  line.onpointerdown = (event) => {
    event.preventDefault()
    line.focus({ preventScroll: true })
    line.setPointerCapture(event.pointerId)
  }
  line.onpointermove = ({ clientX, pointerId }) => {
    if (line.hasPointerCapture(pointerId)) keep(shareTo(clientX))
  }
  line.onkeydown = ({ key }) => {
    const step = { ArrowLeft: -2, ArrowRight: 2 }[key]
    if (step) keep(measured() + (side === "left" ? step : -step))
  }
  line.ondblclick = () => {
    localStorage.removeItem(key)
    root.style.removeProperty(`--${name}`)
    line.ariaValueNow = String(Math.round(measured()))
  }
}
