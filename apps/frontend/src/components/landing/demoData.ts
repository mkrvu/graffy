import { ds } from "@/lib/graph/build"
import { ClanGraph, GraphItem, PersonalGraph } from "@/lib/graph/types"

// Демо-данные для лендинга: детерминированные, чтобы граф выглядел одинаково при каждом заходе.
const XP = [5, 10, 25, 50]
const TASKS = [
  "Сдать лабораторную", "Купить продукты", "Подготовить презентацию", "Разобрать почту", "Позвонить маме",
  "Дочитать главу", "Отправить отчёт", "Убраться дома", "Сходить в зал", "Записаться к врачу",
  "Решить задачи по матану", "Сверстать лендинг", "Созвон с командой", "Написать эссе",
]
const HABITS = ["Пробежка", "Чтение", "Вода 2 л", "Английский", "Медитация"]

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const addDays = (base: Date, n: number) => {
  const d = new Date(base)
  d.setUTCDate(d.getUTCDate() + n)
  return d
}

export function demoPersonal(opts: { seed?: number; days?: number; nickname?: string; color?: string; id?: string; activity?: number } = {}): PersonalGraph {
  const { seed = 7, days = 70, nickname = "graffy", color = "#9957FF", id = "demo", activity = 0.8 } = opts
  const r = rng(seed)
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const start = addDays(today, -days)
  const items: GraphItem[] = []
  let n = 0
  for (let i = 0; i <= days; i++) {
    const date = ds(addDays(start, i))
    if (r() > activity) continue
    const count = 1 + Math.floor(r() * 4)
    for (let k = 0; k < count; k++) {
      const habit = r() < 0.4
      const f = Math.min(3, Math.floor(r() * r() * 4.6))
      const title = habit ? HABITS[Math.floor(r() * HABITS.length)] : TASKS[Math.floor(r() * TASKS.length)]
      items.push({ id: `${id}-${n}`, refId: `${id}-${n}`, kind: habit ? "h" : "t", title, difficulty: f, date, xp: XP[f] })
      n++
    }
  }
  const tasks = items.filter(x => x.kind === "t").length
  return {
    user: { id, nickname, color, createdAt: ds(start) + "T00:00:00Z" },
    items,
    today: ds(today),
    stats: {
      xp: items.reduce((a, x) => a + x.xp, 0),
      tasks,
      habits: items.length - tasks,
      growthDays: new Set(items.map(x => x.date)).size,
      recordStreak: 9,
      currentStreak: 4,
    },
  }
}

// Граф, «выращенный» до дня cursor: для анимации роста.
export function grownUntil(g: PersonalGraph, cursorDays: number): PersonalGraph {
  const start = new Date(g.user.createdAt)
  const cut = ds(addDays(start, cursorDays))
  return { ...g, today: cut, items: g.items.filter(x => x.date <= cut) }
}

export function demoClan(): ClanGraph {
  return {
    clanId: "demo-clan",
    name: "Совы",
    color: "#2FA8F5",
    members: [
      demoPersonal({ seed: 11, days: 34, nickname: "anya", color: "#E0407F", id: "a", activity: 0.75 }),
      demoPersonal({ seed: 23, days: 34, nickname: "timur", color: "#2BB673", id: "t", activity: 0.6 }),
      demoPersonal({ seed: 37, days: 34, nickname: "lera", color: "#FFA41B", id: "l", activity: 0.7 }),
    ],
  }
}
