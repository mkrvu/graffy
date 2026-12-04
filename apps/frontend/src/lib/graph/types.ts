// Данные графа с бэка (GET /graph/me, /graph/clan, /graph/global).

export interface GraphUser {
  id: string
  nickname: string
  avatarUrl?: string | null
  color: string
  createdAt: string
  clanId?: string | null
  clanName?: string | null
}

export interface GraphItem {
  id: string
  refId: string
  kind: "t" | "h"
  title: string
  difficulty: number
  date: string
  xp: number
}

export interface GraphStats {
  xp: number
  tasks: number
  habits: number
  growthDays: number
  recordStreak: number
  currentStreak: number
}

export interface PersonalGraph {
  user: GraphUser
  items: GraphItem[]
  stats: GraphStats
  today: string
}

export interface ClanGraph {
  clanId: string
  name: string
  color: string
  members: PersonalGraph[]
}

export interface GlobalUser {
  id: string
  nickname: string
  avatarUrl?: string | null
  color: string
  clanId?: string | null
  clanName?: string | null
  referredBy?: string | null
  xp: number
  level: number
  growthDays: number
  inactiveDays: number
}

export interface GlobalMap {
  users: GlobalUser[]
  stats: { xp: number; tasks: number; habits: number; growthDays: number }
  today: string
}

export interface GraphToggles {
  t: boolean
  h: boolean
  d: boolean
  m: boolean
}

// Узел, который видит движок.
export type NodeType = "u" | "c" | "m" | "d" | "i"

export interface GNode {
  id: string
  t: NodeType
  r: number
  lab: string
  // Насыщенность 0..1 (0 — белый узел).
  v: number
  color: string
  // Родитель — откуда узел «вырастает» при первом появлении.
  p?: string
  k?: "t" | "h"
  f?: number
  img?: string | null
  // «Космический мусор» на общей карте: 0..1, насколько далеко и бледно.
  debris?: number
  payload?: NodePayload
  // Поля физики (заполняет движок).
  x?: number
  y?: number
  vx?: number
  vy?: number
}

export type NodePayload =
  | { kind: "user"; userId: string; nickname: string; level?: number; xp?: number; clanName?: string | null; own?: boolean }
  | { kind: "clan"; name: string; members: number }
  | { kind: "month"; month: string; items: GraphItem[]; xp: number }
  | { kind: "day"; date: string; items: GraphItem[]; xp: number }
  | { kind: "item"; item: GraphItem }

export interface GLink {
  a: string
  b: string
  l: number
  w: number
}

export interface GraphModel {
  nodes: GNode[]
  links: GLink[]
  // Можно ли таскать узлы (на общей карте нельзя).
  draggable: boolean
}
