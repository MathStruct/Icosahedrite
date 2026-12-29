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
import { graphView, type GraphData, type GraphNode, type GraphView, type Kind } from "./graphView"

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
    card: read("graph-card"),
    code: read("graph-code"),
    here: read("dark"),
    tag: read("tertiary"),
    line: read("lightgray"),
    // opaque: lines that are each see-through would add up where they cross
    faint: plain("color-mix(in srgb, var(--lightgray) 30%, var(--light))"),
    paper: read("light"),
  }
  probe.remove()
  return result
}

/** draws the graph into `box`; returns what stops it */
function draw(box: HTMLElement, { nodes: plain, edges }: GraphView, whole: boolean): () => void {
  const canvas = element("canvas", { role: "img", "aria-label": strings.graph })
  box.append(canvas)
  const context = canvas.getContext("2d")!
  const font = getComputedStyle(document.body).fontFamily
  let palette = colours(canvas)

  const nodes = plain as Node[]
  const links = edges.map((edge) => ({ ...edge, source: nodes[edge.from], target: nodes[edge.to] }))
  const radius = (node: GraphNode) => 2 + Math.sqrt(node.weight)
  const ranked = [...nodes].sort((a, b) => a.rank - b.rank)
  const widths = new Map<Node, number>()
  /** how wide a node's name is on the screen */
  const widthOf = (node: Node) => {
    let known = widths.get(node)
    if (known === undefined) {
      const before = context.font
      context.font = `11px ${font}`
      widths.set(node, (known = context.measureText(node.label).width))
      context.font = before
    }
    return known
  }
  let width = box.clientWidth
  let height = box.clientHeight
  let zoom = whole ? 0.9 : 1.1
  let shift = { x: 0, y: 0 }
  let hovered: Node | undefined
  let near = new Set<Node>()
  let frame = 0
  /** until the reader moves or zooms it, the graph is as large as fits */
  let fitted = true
  /** the zoom at which all of it was last in view */
  let resting = zoom
  /** how far the names of the whole graph have appeared: they wait until it hardly moves */
  let named = 0
  /** how far each node is shown in full, from 0, a faint dot, to 1 */
  const strengths = new Map<Node, number>()
  /** the radius a node is drawn with */
  const sizeOf = (node: Node) => {
    const full = radius(node)
    const small = Math.min(full, 2 / zoom)
    return small + (full - small) * (strengths.get(node) ?? 1)
  }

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

    if (fitted) resting = zoom

    // what is in view, in the graph's measure
    const left = (-width / 2 - shift.x) / zoom
    const right = left + width / zoom
    const top = (-height / 2 - shift.y) / zoom
    const bottom = top + height / zoom

    // the closer the reader, the more nodes are shown in full: about as many in view at any zoom
    const room = 36 * (zoom / resting) ** 2
    const strength = (node: Node) => {
      if (!whole || node === hovered || near.has(node) || node.slug === here) return 1
      const most = node.kind === "tag" ? room / 3 : room
      return Math.max(0, Math.min(1, (1.25 - (node.rank + 1) / most) * 4))
    }
    for (const node of nodes) strengths.set(node, strength(node))

    /** the head of an arrow that ends at the node `to` */
    const head = (from: Node, to: Node) => {
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
      const [x, y] = [(to.x - from.x) / length, (to.y - from.y) / length]
      const edge = sizeOf(to) + 1 / zoom
      const [tipX, tipY] = [to.x - x * edge, to.y - y * edge]
      const size = 6 / zoom
      context.beginPath()
      context.moveTo(tipX, tipY)
      context.lineTo(tipX - size * (x + y * 0.45), tipY - size * (y - x * 0.45))
      context.lineTo(tipX - size * (x - y * 0.45), tipY - size * (y + x * 0.45))
      context.fill()
    }

    context.lineWidth = 1 / zoom
    for (const active of [false, true]) {
      if (active && !hovered) break
      for (const { source, target, mutual } of links) {
        if (active !== (source === hovered || target === hovered)) continue
        if (Math.max(source.x, target.x) < left || Math.min(source.x, target.x) > right) continue
        if (Math.max(source.y, target.y) < top || Math.min(source.y, target.y) > bottom) continue
        // a line is there as soon as one of its ends is
        const alpha = hovered ? 1 : Math.max(strengths.get(source)!, strengths.get(target)!)
        if (!alpha) continue
        context.globalAlpha = alpha
        context.strokeStyle = !active
          ? hovered
            ? palette.faint
            : palette.line
          : source === hovered || mutual
            ? palette.here
            : palette.note
        // each line a path of its own: one path of thousands that cross takes two to three times as long
        context.beginPath()
        context.moveTo(source.x, source.y)
        context.lineTo(target.x, target.y)
        context.stroke()
        if (active && target.kind !== "tag") {
          context.fillStyle = context.strokeStyle
          head(source, target)
          if (mutual) head(target, source)
        }
      }
    }
    // the relations with a type show their direction when the reader is close, over the other lines
    const close = whole ? Math.max(0, Math.min(1, zoom / resting - 1.5)) : 1
    if (close && !hovered) {
      context.strokeStyle = context.fillStyle = palette.note
      for (const { source, target, directed } of links) {
        if (!directed) continue
        context.globalAlpha = close * Math.max(strengths.get(source)!, strengths.get(target)!)
        context.beginPath()
        context.moveTo(source.x, source.y)
        context.lineTo(target.x, target.y)
        context.stroke()
        head(source, target)
      }
    }
    for (const node of nodes) {
      const shown = strengths.get(node)!
      const size = sizeOf(node)
      context.globalAlpha = hovered && whole && !near.has(node) ? 0.2 : 0.35 + 0.65 * shown
      context.beginPath()
      if (node.kind === "card")
        context.roundRect(
          node.x - size * 0.9,
          node.y - size * 0.9,
          size * 1.8,
          size * 1.8,
          size / 2,
        )
      else context.arc(node.x, node.y, size, 0, 2 * Math.PI)
      context.fillStyle =
        node.kind === "tag" ? palette.paper : node.slug === here ? palette.here : palette[node.kind]
      context.fill()
      if (node.kind === "tag") {
        context.lineWidth = Math.min(1.5, size / 2)
        context.strokeStyle = palette.tag
        context.stroke()
      }
    }
    context.textAlign = "center"
    if (hovered) {
      context.font = `${10 / zoom}px ${font}`
      context.fillStyle = palette.tag
      context.globalAlpha = 1
      for (const { source, target, label } of links)
        if (label !== undefined && (source === hovered || target === hovered))
          context.fillText(label, (source.x + target.x) / 2, (source.y + target.y) / 2)
    }
    // the names: in the whole graph those of the nodes shown in full, the most prominent first, as
    // far as there is room; around a note they appear as the reader comes closer
    const visible = whole ? named : Math.max(0, Math.min(1, (zoom - 1.1) / 1.4))
    context.font = `${11 / zoom}px ${font}`
    context.fillStyle = palette.here
    context.strokeStyle = palette.paper
    context.lineWidth = 3 / zoom
    context.lineJoin = "round"
    const taken: [left: number, right: number, base: number][] = []
    for (const node of hovered ? [hovered, ...ranked] : ranked) {
      if (node === hovered && taken.length) continue
      const alpha =
        node === hovered
          ? 1
          : visible * (hovered && !near.has(node) ? (whole ? 0 : 0.3) : strengths.get(node)!)
      if (!alpha) continue
      const half = widthOf(node) / 2 / zoom
      const base = node.y - sizeOf(node) - 4 / zoom
      if (node.x + half < left || node.x - half > right) continue
      if (base < top || base - 12 / zoom > bottom) continue
      if (whole) {
        const covers = ([from, to, other]: (typeof taken)[number]) =>
          node.x - half < to && node.x + half > from && Math.abs(base - other) < 13 / zoom
        if (taken.some(covers)) continue
        taken.push([node.x - half, node.x + half, base])
      }
      context.globalAlpha = alpha
      context.strokeText(node.label, node.x, base)
      context.fillText(node.label, node.x, base)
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
      named = Math.max(named, Math.min(1, (0.12 - simulation.alpha()) * 20))
      repaint()
    })
  if (whole) simulation.force("radial", forceRadial(Math.min(width, height) * 0.4).strength(0.2))
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    simulation.stop().tick(300)
    named = 1
  }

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
      const d = Math.hypot(node.x - x, node.y - y) - sizeOf(node)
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
    const shown = new Set(graphView(graph).nodes.map(({ kind }) => kind))
    const kinds = (["note", "card", "code", "tag"] satisfies Kind[]).filter((k) => shown.has(k))
    const legend = element("ul", { class: "graph-legend" })
    for (const kind of kinds)
      legend.append(element("li", { "data-kind": kind }, strings.kinds[kind]))
    whole = {
      box,
      dialog: modal("graph-window", strings.close, box, ...(kinds[1] ? [legend] : [])),
    }
  }
  whole.dialog.showModal()
  const stop = draw(whole.box, graphView(graph), true)
  whole.dialog.addEventListener("close", stop, { once: true })
}
