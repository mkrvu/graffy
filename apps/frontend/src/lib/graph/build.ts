import { ClanGraph, GLink, GNode, GlobalMap, GraphItem, GraphModel, GraphToggles, PersonalGraph } from "./types"

export const MONTHS_SHORT = ["янв", "февр", "март", "апр", "май", "июнь", "июль", "авг", "сент", "окт", "нояб", "дек"]
export const MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"]
export const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]

// XP за день, при котором день окрашен полностью. День с 60 XP ярче дня с 30 XP.
const FULL_DAY_XP = 100
// Сколько дней без выполнений до начала бледнения и до остановки роста.
const FADE_FROM = 7
const STOP_AT = 30

const pad = (n: number) => String(n).padStart(2, "0")
export const ds = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
export const pd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const addD = (s: string, n: number) => {
  const d = pd(s)
  d.setUTCDate(d.getUTCDate() + n)
  return ds(d)
}
const daysBetween = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 86400000)

export function dayLabel(date: string) {
  const d = pd(date)
  return `${d.getUTCDate()} ${MONTHS_GEN[d.getUTCMonth()]}`
}
export function monthLabel(month: string) {
  return `${MONTHS[+month.slice(5, 7) - 1]} ${month.slice(0, 4)}`
}

interface Sub {
  nodes: GNode[]
  links: GLink[]
}

// Граф одного пользователя: пользователь → месяц → день → выполненные задачи и привычки.
// Дни без выполнений тоже создаются (белые), с даты регистрации по сегодня.
function personalSub(g: PersonalGraph, tg: GraphToggles, prefix: string, rootId: string, maxItems = 900): Sub {
  const color = g.user.color || "#9957FF"
  const items = g.items.filter(x => (x.kind === "t" && tg.t) || (x.kind === "h" && tg.h)).slice(-maxItems)
  const allItems = g.items
  const nodes: GNode[] = []
  const links: GLink[] = []

  const start = g.user.createdAt.slice(0, 10)
  const lastActive = allItems.length ? allItems[allItems.length - 1].date : start
  const inactive = Math.max(0, daysBetween(lastActive, g.today))
  // От 30 дней неактивности граф перестаёт расти.
  const end = inactive >= STOP_AT ? addD(lastActive, STOP_AT) : g.today
  // От 7 дней уже созданные дни бледнеют, начиная с последних.
  const fadeLevel = inactive >= FADE_FROM ? Math.min(1, (inactive - FADE_FROM + 1) / (STOP_AT - FADE_FROM)) : 0

  const byDay = new Map<string, { xp: number; it: GraphItem[]; all: GraphItem[] }>()
  for (const x of allItems) {
    const o = byDay.get(x.date) ?? { xp: 0, it: [], all: [] }
    o.xp += x.xp
    o.all.push(x)
    byDay.set(x.date, o)
  }
  for (const x of items) byDay.get(x.date)!.it.push(x)

  const total = Math.max(1, daysBetween(start, end) + 1)
  const months = new Map<string, { sum: number; days: number; xp: number; items: GraphItem[] }>()
  const dayNodes: GNode[] = []
  for (let i = 0, d = start; i < total && i < 4000; i++, d = addD(d, 1)) {
    const o = byDay.get(d)
    let v = o ? Math.min(1, o.xp / FULL_DAY_XP) : 0
    if (o && o.all.length && v < 0.12) v = 0.12
    if (fadeLevel > 0) {
      // Последние дни бледнеют сильнее, старые — позже.
      const recency = i / Math.max(1, total - 1)
      v *= 1 - Math.min(1, fadeLevel * (0.35 + 0.65 * recency) * 1.1)
    }
    const m = d.slice(0, 7)
    const mo = months.get(m) ?? { sum: 0, days: 0, xp: 0, items: [] }
    mo.sum += v
    mo.days += 1
    mo.xp += o?.xp ?? 0
    if (o) mo.items.push(...o.all)
    months.set(m, mo)
    dayNodes.push({
      id: `${prefix}d${d}`, t: "d", r: 7, lab: String(pd(d).getUTCDate()), v, color, p: `${prefix}m${m}`,
      payload: { kind: "day", date: d, items: o?.all ?? [], xp: o?.xp ?? 0 },
    })
  }

  for (const [m, o] of Array.from(months.entries())) {
    // Насыщенность месяца складывается из его дней: 29 белых и 1 насыщенный — почти белый.
    const v = Math.min(1, o.sum / 30)
    nodes.push({
      id: `${prefix}m${m}`, t: "m", r: 15, lab: MONTHS_SHORT[+m.slice(5) - 1], v, color, p: rootId,
      payload: { kind: "month", month: m, items: o.items, xp: o.xp },
    })
    links.push({ a: rootId, b: `${prefix}m${m}`, l: 110, w: 2.2 })
  }

  if (tg.d) {
    for (const n of dayNodes) {
      nodes.push(n)
      links.push({ a: n.p!, b: n.id, l: 42, w: 1.3 })
    }
  }

  const dayIndex = new Map<string, number>()
  for (const x of items) {
    const parent = tg.d ? `${prefix}d${x.date}` : `${prefix}m${x.date.slice(0, 7)}`
    const k = (dayIndex.get(x.date) ?? 0) + 1
    dayIndex.set(x.date, k)
    const id = `${prefix}i${x.id}`
    nodes.push({
      id, t: "i", k: x.kind, f: x.difficulty, r: x.kind === "h" ? 6.4 : 6, lab: x.title, v: 1, color, p: parent,
      payload: { kind: "item", item: x },
    })
    links.push({ a: parent, b: id, l: tg.d ? 18 : 30, w: 0.9 })
  }
  return { nodes, links }
}

export function buildPersonal(g: PersonalGraph, tg: GraphToggles, own = true): GraphModel {
  const root: GNode = {
    id: "u", t: "u", r: 22, lab: "@" + g.user.nickname, v: 1, color: g.user.color || "#9957FF", img: g.user.avatarUrl,
    payload: { kind: "user", userId: g.user.id, nickname: g.user.nickname, xp: g.stats.xp, clanName: g.user.clanName, own },
  }
  const sub = personalSub(g, tg, "", "u")
  return { nodes: [root, ...sub.nodes], links: sub.links, draggable: true }
}

// Клан: графы участников объединены вокруг узла клана, цвет — цвет клана.
export function buildClan(c: ClanGraph, tg: GraphToggles, meId?: string): GraphModel {
  const hub: GNode = { id: "c", t: "c", r: 18, lab: c.name, v: 1, color: c.color, payload: { kind: "clan", name: c.name, members: c.members.length } }
  const nodes: GNode[] = [hub]
  const links: GLink[] = []
  const per = Math.max(120, Math.floor(1400 / Math.max(1, c.members.length)))
  c.members.forEach((m, i) => {
    const uid = `u${i}`
    nodes.push({
      id: uid, t: "u", r: 18, lab: "@" + m.user.nickname, v: 1, color: c.color, img: m.user.avatarUrl, p: "c",
      payload: { kind: "user", userId: m.user.id, nickname: m.user.nickname, xp: m.stats.xp, clanName: c.name, own: m.user.id === meId },
    })
    links.push({ a: "c", b: uid, l: 160, w: 2.6 })
    const sub = personalSub({ ...m, user: { ...m.user, color: c.color } }, tg, `${i}:`, uid, per)
    nodes.push(...sub.nodes)
    links.push(...sub.links)
  })
  return { nodes, links, draggable: true }
}

// Общая карта: только пользователи. Приглашённые связаны с пригласившим, участники клана — между собой.
// Неактивные от 30 дней уходят в «космический мусор» на краю и бледнеют до белого.
export function buildGlobal(map: GlobalMap, meId?: string): GraphModel {
  const nodes: GNode[] = []
  const links: GLink[] = []
  const ids = new Set(map.users.map(u => u.id))
  const clanFirst = new Map<string, string>()
  for (const u of map.users) {
    const debris = u.inactiveDays >= STOP_AT ? Math.min(1, (u.inactiveDays - STOP_AT) / 60 + 0.25) : 0
    nodes.push({
      id: u.id, t: "u", r: 9 + Math.min(14, Math.log2(1 + u.xp / 50) * 2), lab: "@" + u.nickname, v: 1 - debris * 0.85,
      color: u.color || "#9957FF", img: u.avatarUrl, debris,
      payload: { kind: "user", userId: u.id, nickname: u.nickname, level: u.level, xp: u.xp, clanName: u.clanName, own: u.id === meId },
    })
    if (u.referredBy && ids.has(u.referredBy) && !debris) links.push({ a: u.referredBy, b: u.id, l: 70, w: 1.4 })
    if (u.clanId && !debris) {
      const first = clanFirst.get(u.clanId)
      if (first) links.push({ a: first, b: u.id, l: 46, w: 2.2 })
      else clanFirst.set(u.clanId, u.id)
    }
  }
  return { nodes, links, draggable: false }
}
