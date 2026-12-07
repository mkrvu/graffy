import { GLink, GNode, GraphModel } from "./types"

// Интерактивный граф на canvas, как Graph View в Obsidian: силовая раскладка, перетаскивание узлов
// с «гравитацией», зум колесом и щипком, панорамирование, подсветка соседей при наведении,
// сетка фона, которая двигается вместе с картой, плавное появление узлов.

type N = GNode & {
  x: number; y: number; vx: number; vy: number
  h: number; s: number; delay: number
  nb: Set<string>
  pinned?: boolean
}
type L = GLink & { A: N; B: N }

export interface EngineOptions {
  dark: boolean
  bg: string
  onSelect?: (n: GNode | null) => void
  emptyText?: string
  // Отступы при «вписывании» графа: сверху виджет, снизу навигация.
  padTop?: number
  padBottom?: number
  // "modifier": колесо масштабирует только с Ctrl/⌘ (и щипком тачпада), иначе прокручивает страницу.
  wheel?: "always" | "modifier"
}

const hx = (h: string) => {
  const s = h.replace("#", "")
  const f = s.length === 3 ? s.split("").map(c => c + c).join("") : s.padEnd(6, "0").slice(0, 6)
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16) || 0)
}
export const mix = (a: string, b: string, t: number) => {
  const A = hx(a), B = hx(b)
  return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t)))).join(",") + ")"
}
const rgba = (a: string, al: number) => "rgba(" + hx(a).join(",") + "," + al + ")"

const CHARGE: Record<string, number> = { u: -600, c: -700, m: -280, d: -70, i: -16 }
const CACHE = new Map<string, { pos: Map<string, { x: number; y: number }>; view: { x: number; y: number; k: number } | null }>()

export class GraphEngine {
  private cv: HTMLCanvasElement
  private box: HTMLElement
  private ctx: CanvasRenderingContext2D
  private opt: EngineOptions
  private key: string
  private nodes: N[] = []
  private links: L[] = []
  private byId = new Map<string, N>()
  private draggable = true
  private alpha = 1
  private aT = 0
  private W = 0
  private H = 0
  private dpr = 1
  private view = { x: 0, y: 0, k: 1 }
  private tv = { x: 0, y: 0, k: 1 }
  private fresh = true
  private interacted = false
  private t0 = performance.now()
  private hover: N | null = null
  private sel: N | null = null
  private drag: { n: N | null; wx: number; wy: number; pan?: boolean; x?: number; y?: number } | null = null
  private raf = 0
  private alive = true
  private dirty = true
  private ro: ResizeObserver
  private imgs = new Map<string, HTMLImageElement>()
  private red: boolean
  private P = new Map<number, { x: number; y: number }>()
  private pinch: { d: number } | null = null
  private moved = false
  private start: { x: number; y: number } | null = null
  private global = false
  private cleanup: (() => void)[] = []

  constructor(cv: HTMLCanvasElement, key: string, opt: EngineOptions) {
    this.cv = cv
    this.box = cv.parentElement as HTMLElement
    this.ctx = cv.getContext("2d")!
    this.opt = opt
    this.key = key
    this.red = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
    const cache = CACHE.get(key)
    if (cache?.view) {
      this.view = { ...cache.view }
      this.tv = { ...cache.view }
      this.fresh = false
    }
    this.ro = new ResizeObserver(() => this.size())
    this.ro.observe(this.box)
    this.size()
    this.bind()
    this.loop()
  }

  setOptions(opt: Partial<EngineOptions>) {
    this.opt = { ...this.opt, ...opt }
    this.dirty = true
  }

  setModel(model: GraphModel) {
    const cache = CACHE.get(this.key) ?? { pos: new Map(), view: null }
    CACHE.set(this.key, cache)
    // Сохраняем позиции текущих узлов, чтобы переключение тумблеров не «взрывало» граф.
    for (const n of this.nodes) cache.pos.set(n.id, { x: n.x, y: n.y })
    this.draggable = model.draggable
    this.global = !model.draggable
    const byId = new Map<string, N>()
    const nodes: N[] = []
    const singleUser = model.nodes.filter(x => x.t === "u").length === 1
    model.nodes.forEach((g, i) => {
      const c = cache.pos.get(g.id)
      const p = g.p ? byId.get(g.p) : undefined
      const n = g as N
      if (c) Object.assign(n, { x: c.x, y: c.y, vx: 0, vy: 0, s: 1, delay: 0 })
      else {
        const a = Math.random() * Math.PI * 2
        const rr = g.t === "m" ? 40 : g.t === "d" ? 14 : g.t === "u" && this.global ? 120 + Math.random() * 160 : 6
        n.x = (p ? p.x : 0) + Math.cos(a) * rr
        n.y = (p ? p.y : 0) + Math.sin(a) * rr
        n.vx = n.vy = 0
        n.s = this.red ? 1 : 0
        n.delay = this.red ? 0 : Math.min(900, i * 3)
      }
      n.h = 1
      n.nb = new Set([n.id])
      n.pinned = (n.t === "u" && !this.global && singleUser) || n.t === "c"
      byId.set(n.id, n)
      nodes.push(n)
      if (g.img && !this.imgs.has(g.img)) {
        const img = new Image()
        img.onload = () => (this.dirty = true)
        img.src = g.img
        this.imgs.set(g.img, img)
      }
    })
    const links: L[] = []
    for (const l of model.links) {
      const A = byId.get(l.a), B = byId.get(l.b)
      if (!A || !B) continue
      A.nb.add(B.id)
      B.nb.add(A.id)
      links.push({ ...l, A, B })
    }
    this.nodes = nodes
    this.links = links
    this.byId = byId
    this.hover = null
    if (this.sel && !byId.has(this.sel.id)) this.sel = null
    this.alpha = cache.pos.size ? Math.max(this.alpha, 0.35) : 1
    this.t0 = performance.now()
    if (!cache.view) {
      this.fresh = true
      this.interacted = false
    }
    this.dirty = true
  }

  fit() {
    this.interacted = true
    this.doFit()
  }

  destroy() {
    this.alive = false
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.cleanup.forEach(f => f())
    const cache = CACHE.get(this.key) ?? { pos: new Map(), view: null }
    cache.view = { ...this.tv }
    for (const n of this.nodes) cache.pos.set(n.id, { x: n.x, y: n.y })
    CACHE.set(this.key, cache)
  }

  private size() {
    const r = this.box.getBoundingClientRect()
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.W = r.width
    this.H = r.height
    this.cv.width = Math.max(1, this.W * this.dpr)
    this.cv.height = Math.max(1, this.H * this.dpr)
    this.cv.style.width = this.W + "px"
    this.cv.style.height = this.H + "px"
    if (this.fresh && !CACHE.get(this.key)?.view) {
      this.view.x = this.tv.x = this.W / 2
      this.view.y = this.tv.y = this.H / 2
    }
    this.dirty = true
  }

  private doFit() {
    if (!this.nodes.length) return
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9
    for (const n of this.nodes) {
      if (n.debris && this.nodes.length > 3) continue
      a = Math.min(a, n.x - n.r); b = Math.min(b, n.y - n.r)
      c = Math.max(c, n.x + n.r); d = Math.max(d, n.y + n.r + 14)
    }
    if (a > c) return
    const top = this.opt.padTop ?? 28, bot = this.opt.padBottom ?? 28
    const avail = Math.max(120, this.H - top - bot)
    const k = Math.max(0.2, Math.min(this.nodes.length < 4 ? 1.2 : 2.2, (this.W - 40) / (c - a || 1), avail / (d - b || 1)))
    this.tv = { k, x: this.W / 2 - (k * (a + c)) / 2, y: top + avail / 2 - (k * (b + d)) / 2 }
  }

  private tick() {
    this.alpha += (this.aT - this.alpha) * 0.03
    const N = this.nodes, n = N.length, alpha = this.alpha
    const cutoff = this.global ? 160000 : 52000
    for (let i = 0; i < n; i++) {
      const p = N[i]
      for (let j = i + 1; j < n; j++) {
        const q = N[j]
        let dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy
        if (d2 > cutoff) continue
        if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1 }
        const cq = this.global ? -900 : CHARGE[q.t], cp = this.global ? -900 : CHARGE[p.t]
        const fp = (cq * alpha) / d2, fq = (cp * alpha) / d2
        p.vx += dx * fp; p.vy += dy * fp
        q.vx -= dx * fq; q.vy -= dy * fq
      }
    }
    for (const l of this.links) {
      const A = l.A, B = l.B
      let dx = B.x + B.vx - A.x - A.vx, dy = B.y + B.vy - A.y - A.vy
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const f = ((d - l.l) / d) * alpha * 0.6
      const ba = A.nb.size / (A.nb.size + B.nb.size)
      dx *= f; dy *= f
      B.vx -= dx * ba; B.vy -= dy * ba
      A.vx += dx * (1 - ba); A.vy += dy * (1 - ba)
    }
    for (const p of N) {
      if (this.global) {
        const dist = Math.hypot(p.x, p.y) || 1
        if (p.debris) {
          // Мусор держится на кольце за границей активной зоны.
          const R = 420 + p.debris * 160
          const f = ((R - dist) / dist) * 0.05 * alpha
          p.vx += p.x * f; p.vy += p.y * f
        } else {
          p.vx -= p.x * 0.012 * alpha; p.vy -= p.y * 0.012 * alpha
        }
      } else {
        p.vx -= p.x * 0.004 * alpha; p.vy -= p.y * 0.004 * alpha
      }
      if (this.drag && this.drag.n === p) { p.x = this.drag.wx; p.y = this.drag.wy; p.vx = p.vy = 0; continue }
      if (p.pinned) { p.x += -p.x * 0.1; p.y += -p.y * 0.1; p.vx = p.vy = 0; continue }
      p.vx *= 0.58; p.vy *= 0.58
      p.x += p.vx; p.y += p.vy
    }
  }

  private fill(p: N) {
    if (p.t === "u" || p.t === "c" || p.t === "i") return p.debris ? mix(p.color, "#ffffff", p.debris * 0.85) : p.color
    // v = 0 → белый узел, v = 1 → полный цвет.
    return mix("#ffffff", p.color, p.v)
  }

  private shapePath(f: number, x: number, y: number, r: number) {
    const ctx = this.ctx
    ctx.beginPath()
    if (f <= 0) { ctx.arc(x, y, r, 0, Math.PI * 2); return }
    const sides = f === 1 ? 3 : f === 2 ? 4 : 6
    const rot = f === 2 ? Math.PI / 4 : -Math.PI / 2
    const rr = f === 2 ? r * 1.25 : f === 1 ? r * 1.25 : r * 1.12
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * 2 * Math.PI) / sides
      const px = x + rr * Math.cos(a), py = y + rr * Math.sin(a) + (f === 1 ? r * 0.18 : 0)
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
    }
    ctx.closePath()
  }

  private rrect(x: number, y: number, w: number, h: number, r: number) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  private label(text: string, x: number, y: number, size: number, weight: number, color: string, pill = false) {
    const ctx = this.ctx
    ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    if (pill) {
      const tw = ctx.measureText(text).width + 12
      this.rrect(x - tw / 2, y - size * 0.8, tw, size * 1.6, size * 0.8)
      ctx.fillStyle = this.opt.bg
      ctx.fill()
    }
    ctx.fillStyle = color
    ctx.fillText(text, x, y + 0.5)
  }

  private draw() {
    const { ctx, view, W, H, dpr } = this
    const dark = this.opt.dark
    const ink = dark ? "#f2f0f7" : "#1d1d22"
    const mut = dark ? "#8f8c9b" : "#8e8e96"
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = this.opt.bg
    ctx.fillRect(0, 0, W, H)
    // Сетка: тонкие линии с очень низкой прозрачностью, двигается вместе с картой.
    let s = 26 * view.k
    while (s < 13) s *= 2
    while (s > 52) s /= 2
    const ox = ((view.x % s) + s) % s, oy = ((view.y % s) + s) % s
    ctx.lineWidth = 1
    ctx.strokeStyle = dark ? "rgba(255,255,255,.055)" : "rgba(0,0,0,.055)"
    ctx.beginPath()
    for (let x = ox; x < W; x += s) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H) }
    for (let y = oy; y < H; y += s) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5) }
    ctx.stroke()

    ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y)
    const foc = this.hover || this.sel, now = performance.now()

    if (this.global) {
      // Граница активной зоны.
      ctx.setLineDash([6, 8])
      ctx.strokeStyle = dark ? "rgba(255,255,255,.12)" : "rgba(153,87,255,.18)"
      ctx.lineWidth = 1.2 / view.k
      ctx.beginPath()
      ctx.arc(0, 0, 330, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }

    for (const p of this.nodes) {
      const tgt = !foc || foc.nb.has(p.id) ? 1 : 0.18
      p.h += (tgt - p.h) * 0.18
      if (p.s < 1 && now - this.t0 > p.delay) p.s = Math.min(1, p.s + 0.06)
    }
    for (const l of this.links) {
      const al = Math.min(l.A.h, l.B.h) * Math.min(l.A.s, l.B.s)
      if (al < 0.02) continue
      ctx.strokeStyle = rgba(l.A.color.length >= 4 ? l.A.color : "#9957ff", 0.32 * al)
      ctx.lineWidth = l.w
      ctx.beginPath()
      ctx.moveTo(l.A.x, l.A.y)
      ctx.lineTo(l.B.x, l.B.y)
      ctx.stroke()
    }

    const labK = Math.max(0, Math.min(1, (view.k - 1.35) / 0.5))
    const dayK = Math.max(0, Math.min(1, (view.k - 0.75) / 0.35))
    for (const p of this.nodes) {
      if (p.s <= 0) continue
      const r = p.r * (0.4 + 0.6 * p.s) * (p === foc ? 1.25 : 1)
      ctx.globalAlpha = p.h * p.s
      if (p.t === "u") {
        const img = p.img ? this.imgs.get(p.img) : undefined
        this.rrect(p.x - r - 3, p.y - r - 3, 2 * r + 6, 2 * r + 6, r * 0.55)
        ctx.fillStyle = this.opt.bg
        ctx.fill()
        this.rrect(p.x - r, p.y - r, 2 * r, 2 * r, r * 0.5)
        ctx.fillStyle = this.fill(p)
        ctx.fill()
        if (img && img.complete && img.naturalWidth) {
          ctx.save()
          this.rrect(p.x - r, p.y - r, 2 * r, 2 * r, r * 0.5)
          ctx.clip()
          const k = Math.max((2 * r) / img.naturalWidth, (2 * r) / img.naturalHeight)
          ctx.drawImage(img, p.x - (img.naturalWidth * k) / 2, p.y - (img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
          ctx.restore()
        } else {
          this.label((p.lab.replace("@", "")[0] || "?").toUpperCase(), p.x, p.y, r * 0.85, 600, "#fff")
        }
        if (!this.global || view.k > 0.55 || p === foc) { const fs = Math.max(9, 10 / view.k); this.label(p.lab, p.x, p.y + r + fs * 1.1, fs, 500, p.debris ? mut : ink, true) }
      } else if (p.t === "c") {
        ctx.beginPath()
        ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2)
        ctx.fillStyle = this.opt.bg
        ctx.fill()
        this.shapePath(3, p.x, p.y, r)
        ctx.fillStyle = p.color
        ctx.fill()
        { const fs = Math.max(9.5, 11 / view.k); this.label(p.lab, p.x, p.y + r + fs * 1.15, fs, 600, ink, true) }
      } else if (p.t === "m" || p.t === "d") {
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fillStyle = this.fill(p)
        ctx.fill()
        // Белые узлы обводим, чтобы их было видно на светлом фоне.
        ctx.lineWidth = p.t === "m" ? 1.4 : 1
        ctx.strokeStyle = p.v < 0.25 ? rgba(p.color, dark ? 0.6 : 0.45) : this.opt.bg
        ctx.stroke()
        // Подпись — под кругом: название месяца, число дня.
        if (p.t === "m") { const fs = Math.min(14, Math.max(8.5, 10 / view.k)); this.label(p.lab, p.x, p.y + r + fs, fs, 600, ink) }
        else if (dayK > 0) {
          ctx.globalAlpha = p.h * p.s * dayK
          this.label(p.lab, p.x, p.y + r + 5.5, 5.5, 500, mut)
        }
      } else {
        const f = p.f ?? 0
        this.shapePath(f, p.x, p.y, r)
        ctx.fillStyle = p.color
        ctx.fill()
        if (p.k === "h") {
          // Привычка — та же фигура с такой же фигурой внутри.
          this.shapePath(f, p.x, p.y, r * 0.5)
          ctx.lineWidth = 1.2
          ctx.strokeStyle = "#ffffff"
          ctx.stroke()
        }
        if (labK > 0 && p.lab) {
          ctx.globalAlpha = p.h * p.s * labK
          ctx.fillStyle = ink
          ctx.font = "400 6px Inter, system-ui, sans-serif"
          ctx.textAlign = "left"
          ctx.textBaseline = "middle"
          ctx.fillText(p.lab.length > 26 ? p.lab.slice(0, 25) + "…" : p.lab, p.x + r + 4, p.y)
        }
      }
    }
    ctx.globalAlpha = 1
    if (this.nodes.length < 2 && this.opt.emptyText) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = mut
      ctx.font = "14px Inter, system-ui, sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(this.opt.emptyText, W / 2, H - 36)
    }
  }

  private loop = () => {
    if (!this.alive) return
    this.raf = requestAnimationFrame(this.loop)
    const running = this.alpha > 0.004 || this.aT > 0
    if (running) { this.tick(); if (!this.red && this.nodes.length < 600) this.tick() }
    const el = performance.now() - this.t0
    if (this.fresh && !this.interacted && (el < 2000 || (this.alpha > 0.03 && el < 7000))) this.doFit()
    const dv = Math.abs(this.tv.x - this.view.x) + Math.abs(this.tv.y - this.view.y) + Math.abs(this.tv.k - this.view.k) * 100
    if (dv > 0.05) {
      const e = this.red ? 1 : 0.16
      this.view.x += (this.tv.x - this.view.x) * e
      this.view.y += (this.tv.y - this.view.y) * e
      this.view.k += (this.tv.k - this.view.k) * e
    }
    const f = this.hover || this.sel
    const anim = this.nodes.some(p => p.s < 1 || Math.abs(p.h - (!f || f.nb.has(p.id) ? 1 : 0.18)) > 0.01)
    if (running || dv > 0.05 || anim || this.dirty) { this.draw(); this.dirty = false }
  }

  private toW(x: number, y: number) {
    return { x: (x - this.view.x) / this.view.k, y: (y - this.view.y) / this.view.k }
  }

  private hit(x: number, y: number) {
    const w = this.toW(x, y)
    let best: N | null = null, bd = 1e9
    for (const p of this.nodes) {
      const d = Math.hypot(p.x - w.x, p.y - w.y)
      if (d < p.r + 8 / this.view.k && d < bd) { bd = d; best = p }
    }
    return best
  }

  private zoomAt(x: number, y: number, f: number) {
    const k = Math.max(0.15, Math.min(6, this.tv.k * f))
    const wx = (x - this.tv.x) / this.tv.k, wy = (y - this.tv.y) / this.tv.k
    this.tv = { k, x: x - wx * k, y: y - wy * k }
    this.interacted = true
  }

  select(n: GNode | null) {
    this.sel = (n as N) ?? null
    this.dirty = true
  }

  private bind() {
    const cv = this.cv
    const pos = (e: PointerEvent | WheelEvent | MouseEvent) => {
      const r = cv.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const down = (e: PointerEvent) => {
      cv.setPointerCapture(e.pointerId)
      const p = pos(e)
      this.P.set(e.pointerId, p)
      this.interacted = true
      if (this.P.size === 2) {
        this.drag = null
        this.aT = 0
        const [a, b] = Array.from(this.P.values())
        this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }
        return
      }
      this.moved = false
      this.start = p
      const n = this.hit(p.x, p.y)
      if (n && !n.pinned && this.draggable) {
        const w = this.toW(p.x, p.y)
        this.drag = { n, wx: w.x, wy: w.y }
        this.aT = 0.28
        this.alpha = Math.max(this.alpha, 0.2)
      } else this.drag = { pan: true, x: p.x, y: p.y, n: null, wx: 0, wy: 0 }
    }
    const move = (e: PointerEvent) => {
      const p = pos(e)
      if (!this.P.has(e.pointerId)) {
        if (e.pointerType === "mouse") {
          const n = this.hit(p.x, p.y)
          if (n !== this.hover) {
            this.hover = n
            cv.style.cursor = n ? (this.draggable && !n.pinned ? "grab" : "pointer") : "default"
            this.dirty = true
          }
        }
        return
      }
      this.P.set(e.pointerId, p)
      if (this.P.size === 2 && this.pinch) {
        const [a, b] = Array.from(this.P.values())
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / this.pinch.d)
        this.view = { ...this.tv }
        this.pinch.d = d
        return
      }
      if (this.start && Math.hypot(p.x - this.start.x, p.y - this.start.y) > 4) this.moved = true
      if (!this.drag) return
      if (this.drag.pan) {
        this.tv.x += p.x - this.drag.x!
        this.tv.y += p.y - this.drag.y!
        this.view.x = this.tv.x
        this.view.y = this.tv.y
        this.drag.x = p.x
        this.drag.y = p.y
        this.dirty = true
      } else {
        const w = this.toW(p.x, p.y)
        this.drag.wx = w.x
        this.drag.wy = w.y
        cv.style.cursor = "grabbing"
      }
    }
    const end = (e: PointerEvent) => {
      const had = this.P.has(e.pointerId)
      this.P.delete(e.pointerId)
      if (this.P.size < 2) this.pinch = null
      if (!had) return
      if (!this.moved && this.P.size === 0) {
        const p = pos(e), n = this.hit(p.x, p.y)
        this.sel = n && this.sel !== n ? n : null
        this.opt.onSelect?.(this.sel)
        this.dirty = true
      }
      if (this.drag && this.drag.n) this.aT = 0
      this.drag = null
      cv.style.cursor = this.hover ? "grab" : "default"
    }
    const leave = () => { if (this.hover) { this.hover = null; this.dirty = true } }
    const wheel = (e: WheelEvent) => {
      if (this.opt.wheel === "modifier" && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const p = pos(e)
      this.zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)))
    }
    const dbl = (e: MouseEvent) => { const p = pos(e); if (!this.hit(p.x, p.y)) this.fit() }
    cv.addEventListener("pointerdown", down)
    cv.addEventListener("pointermove", move)
    cv.addEventListener("pointerup", end)
    cv.addEventListener("pointercancel", end)
    cv.addEventListener("pointerleave", leave)
    cv.addEventListener("wheel", wheel, { passive: false })
    cv.addEventListener("dblclick", dbl)
    this.cleanup.push(() => {
      cv.removeEventListener("pointerdown", down)
      cv.removeEventListener("pointermove", move)
      cv.removeEventListener("pointerup", end)
      cv.removeEventListener("pointercancel", end)
      cv.removeEventListener("pointerleave", leave)
      cv.removeEventListener("wheel", wheel)
      cv.removeEventListener("dblclick", dbl)
    })
  }
}
