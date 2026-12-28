/**
 * The graph of the notes on a canvas: a note's neighbours in the page's panel, the whole site in a
 * window. A node leads to its page; it can be dragged, the graph moved and zoomed.
 */
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceRadial,
  forceSimulation,
  type SimulationNodeDatum,
} from "d3-force"
import { stringsFor } from "../lib/strings"
import graphCss from "../styles/graph.css?url"
import { addStylesheet, base, element, modal } from "./dom"
import { graphView, type GraphData, type GraphNode, type GraphView } from "./graphView"

type Node = GraphNode & SimulationNodeDatum & { x: number; y: number }

const strings = stringsFor(document.documentElement.lang)
/** the simple slug of this page: `a/` for the folder's page `a/index` */
const here = document.body.dataset.slug!.replace(/(^|\/)index$/, "$1") || "/"

let data: Promise<GraphData> | undefined
const load = () => (data ??= fetch(`${base}static/graph.json`).then((response) => response.json()))

/** the page's colours, which a canvas needs as plain values */
function colours(canvas: HTMLElement) {
  const probe = element("i")
  canvas.after(probe)
  const plain = (colour: string) => {
    probe.style.color = colour
    return getComputedStyle(probe).color
  }
  const read = (name: string) => plain(`var(--${name})`)
  const result = {
    note: read("gray"),
    here: read("dark"),
    tag: read("tertiary"),
    line: read("lightgray"),
    // opaque: lines that are each see-through would add up where they cross
    faint: plain("color-mix(in srgb, var(--lightgray) 30%, var(--light))"),
    active: read("gray"),
    paper: read("light"),
  }
  probe.remove()
  return result
}

/** draws the graph into `box`; returns what stops it */
function draw(
  box: HTMLElement,
  { nodes: plain, edges, labels }: GraphView,
  whole: boolean,
): () => void {
  const canvas = element("canvas", { role: "img", "aria-label": strings.graph })
  box.append(canvas)
  const context = canvas.getContext("2d")!
  const font = getComputedStyle(document.body).fontFamily
  let palette = colours(canvas)

  const nodes = plain as Node[]
  const links = edges.map(([a, b]) => ({ source: nodes[a], target: nodes[b] }))
  const radius = (node: GraphNode) => 2 + Math.sqrt(node.degree)
  let width = box.clientWidth
  let height = box.clientHeight
  let zoom = whole ? 0.9 : 1.1
  let shift = { x: 0, y: 0 }
  let hovered: Node | undefined
  let near = new Set<Node>()
  let frame = 0
  /** until the reader moves or zooms it, the graph is as large as fits */
  let fitted = true

  function paint() {
    frame = 0
    if (fitted) {
      const reach = (size: number, axis: "x" | "y") =>
        (size / 2 - 16) / nodes.reduce((most, node) => Math.max(most, Math.abs(node[axis])), 1)
      zoom = Math.max(0.25, Math.min(whole ? 0.9 : 1.1, reach(width, "x"), reach(height, "y")))
    }
    const ratio = devicePixelRatio
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, width, height)
    context.translate(width / 2 + shift.x, height / 2 + shift.y)
    context.scale(zoom, zoom)

    // what is in view, in the graph's measure
    const left = (-width / 2 - shift.x) / zoom
    const right = left + width / zoom
    const top = (-height / 2 - shift.y) / zoom
    const bottom = top + height / zoom

    context.globalAlpha = 1
    context.lineWidth = 1 / zoom
    for (const active of [false, true]) {
      if (active && !hovered) break
      context.strokeStyle = active ? palette.active : hovered ? palette.faint : palette.line
      for (const { source, target } of links) {
        if (active !== (source === hovered || target === hovered)) continue
        if (Math.max(source.x, target.x) < left || Math.min(source.x, target.x) > right) continue
        if (Math.max(source.y, target.y) < top || Math.min(source.y, target.y) > bottom) continue
        // each line a path of its own: one path of thousands that cross takes two to three times as long
        context.beginPath()
        context.moveTo(source.x, source.y)
        context.lineTo(target.x, target.y)
        context.stroke()
      }
    }
    for (const node of nodes) {
      context.globalAlpha = hovered && whole && !near.has(node) ? 0.2 : 1
      context.beginPath()
      context.arc(node.x, node.y, radius(node), 0, 2 * Math.PI)
      context.fillStyle = node.isTag
        ? palette.paper
        : node.slug === here
          ? palette.here
          : palette.note
      context.fill()
      if (node.isTag) {
        context.lineWidth = 1.5
        context.strokeStyle = palette.tag
        context.stroke()
      }
    }
    if (hovered && labels.size) {
      context.font = `${10 / zoom}px ${font}`
      context.textAlign = "center"
      context.fillStyle = palette.tag
      context.globalAlpha = 1
      for (const [i, label] of labels) {
        const { source, target } = links[i]
        if (source === hovered || target === hovered)
          context.fillText(label, (source.x + target.x) / 2, (source.y + target.y) / 2)
      }
    }
    // the names appear as the reader comes closer
    const visible = Math.max(0, Math.min(1, (zoom - 1.1) / 1.4))
    context.font = `${11 / zoom}px ${font}`
    context.textAlign = "center"
    context.fillStyle = palette.here
    for (const node of nodes) {
      context.globalAlpha = node === hovered ? 1 : hovered ? visible * 0.3 : visible
      // (a name is centred on its node, so one beside the view can reach into it)
      const reach = (node.label.length * 11) / zoom
      if (node.x + reach < left || node.x - reach > right) continue
      if (node.y < top || node.y - radius(node) - 20 / zoom > bottom) continue
      if (context.globalAlpha)
        context.fillText(node.label, node.x, node.y - radius(node) - 4 / zoom)
    }
  }
  const repaint = () => (frame ||= requestAnimationFrame(paint))

  let last = performance.now()
  const simulation = forceSimulation(nodes)
    .force("charge", forceManyBody().strength(-50))
    .force("center", forceCenter().strength(whole ? 0.2 : 0.3))
    .force("link", forceLink(links).distance(30))
    .force("collide", forceCollide<Node>(radius).iterations(3))
    .on("tick", () => {
      // a frame is one step; one that took longer makes up for the steps missed, so that the graph
      // comes to rest as soon on a slow machine
      const now = performance.now()
      const missed = Math.min(4, Math.round((now - last) / (1000 / 60)) - 1)
      last = now
      if (missed > 0) simulation.tick(missed)
      repaint()
    })
  if (whole) simulation.force("radial", forceRadial(Math.min(width, height) * 0.4).strength(0.2))
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) simulation.stop().tick(300)

  const resize = new ResizeObserver(() => {
    width = box.clientWidth
    height = box.clientHeight
    canvas.width = width * devicePixelRatio
    canvas.height = height * devicePixelRatio
    paint()
  })
  resize.observe(box)
  const recolour = () => {
    palette = colours(canvas)
    repaint()
  }
  document.addEventListener("themechange", recolour)
  const system = matchMedia("(prefers-color-scheme: dark)")
  system.addEventListener("change", recolour)

  /** the pointer's place in the graph */
  const place = ({ offsetX, offsetY }: MouseEvent) => ({
    x: (offsetX - width / 2 - shift.x) / zoom,
    y: (offsetY - height / 2 - shift.y) / zoom,
  })
  function nodeAt(event: MouseEvent) {
    const { x, y } = place(event)
    let best: Node | undefined
    let distance = Infinity
    for (const node of nodes) {
      const d = Math.hypot(node.x - x, node.y - y) - radius(node)
      if (d < Math.min(distance, 6 / zoom)) [best, distance] = [node, d]
    }
    return best
  }
  function hover(node: Node | undefined) {
    if (node === hovered) return
    hovered = node
    near = new Set(node && [node])
    for (const { source, target } of links) {
      if (source === node) near.add(target)
      if (target === node) near.add(source)
    }
    canvas.style.cursor = node ? "pointer" : "grab"
    repaint()
  }
  function zoomBy(factor: number, x: number, y: number) {
    fitted = false
    const next = Math.max(0.25, Math.min(4, zoom * factor))
    const [dx, dy] = [x - width / 2, y - height / 2]
    shift = {
      x: dx - ((dx - shift.x) * next) / zoom,
      y: dy - ((dy - shift.y) * next) / zoom,
    }
    zoom = next
    repaint()
  }

  const pointers = new Map<number, PointerEvent>()
  let held: Node | undefined
  let moved = 0
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button) return
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, event)
    moved = pointers.size > 1 ? Infinity : 0
    held = pointers.size > 1 ? undefined : nodeAt(event)
    hover(held)
  })
  canvas.addEventListener("pointermove", (event) => {
    const before = pointers.get(event.pointerId)
    if (!before) return hover(nodeAt(event))
    const [dx, dy] = [event.offsetX - before.offsetX, event.offsetY - before.offsetY]
    moved += Math.hypot(dx, dy)
    const other = [...pointers.values()].find((p) => p.pointerId !== event.pointerId)
    pointers.set(event.pointerId, event)
    if (other) {
      const gap = (p: PointerEvent) =>
        Math.hypot(p.offsetX - other.offsetX, p.offsetY - other.offsetY)
      zoomBy(
        gap(event) / Math.max(1, gap(before)),
        (event.offsetX + other.offsetX) / 2,
        (event.offsetY + other.offsetY) / 2,
      )
    } else if (!held) {
      fitted = false
      shift = { x: shift.x + dx, y: shift.y + dy }
      repaint()
    } else if (moved > 4) {
      fitted = false
      ;({ x: held.fx, y: held.fy } = place(event))
      simulation.alphaTarget(0.5).restart()
    }
  })
  const release = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId) || !held) return
    if (event.type === "pointerup" && moved <= 4)
      location.href = base + encodeURI(held.slug === "/" ? "" : held.slug)
    held.fx = held.fy = undefined
    held = undefined
    simulation.alphaTarget(0)
  }
  canvas.addEventListener("pointerup", release)
  canvas.addEventListener("pointercancel", release)
  canvas.addEventListener("pointerleave", () => hover(undefined))
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault()
      zoomBy(2 ** (-event.deltaY / (event.deltaMode ? 20 : 500)), event.offsetX, event.offsetY)
    },
    { passive: false },
  )

  return () => {
    simulation.stop()
    cancelAnimationFrame(frame)
    resize.disconnect()
    document.removeEventListener("themechange", recolour)
    system.removeEventListener("change", recolour)
    canvas.remove()
  }
}

export async function showLocal() {
  const box = document.querySelector<HTMLElement>(".graph-view")!
  if (box.querySelector("canvas")) return
  const [graph] = await Promise.all([load(), addStylesheet(graphCss)])
  if (!box.querySelector("canvas")) draw(box, graphView(graph, here), false)
}

let whole: { dialog: HTMLDialogElement; box: HTMLElement } | undefined

export async function openSite() {
  if (whole?.dialog.open) return whole.dialog.close()
  const [graph] = await Promise.all([load(), addStylesheet(graphCss)])
  if (!whole) {
    const box = element("div", { class: "graph-site" })
    whole = { box, dialog: modal("graph-window", strings.close, box) }
  }
  whole.dialog.showModal()
  const stop = draw(whole.box, graphView(graph), true)
  whole.dialog.addEventListener("close", stop, { once: true })
}
