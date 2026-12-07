'use client'

import { useEffect, useMemo, useState } from "react"
import GraphCanvas from "@/components/graph/GraphCanvas"
import { buildClan, buildPersonal } from "@/lib/graph/build"
import { GraphModel } from "@/lib/graph/types"
import { getLevelProgress } from "@/lib/levels"
import { demoClan, demoPersonal, grownUntil } from "./demoData"

const ALL = { t: true, h: true, d: true, m: true }

export function Shape({ f, habit, color = "#9957FF", size = 18 }: { f: number; habit?: boolean; color?: string; size?: number }) {
  const poly = (r: number) => {
    const sides = f === 1 ? 3 : f === 2 ? 4 : 6
    const rot = f === 2 ? Math.PI / 4 : -Math.PI / 2
    const rr = r * (f === 3 ? 1.12 : 1.25)
    return Array.from({ length: sides }, (_, i) => {
      const a = rot + (i * 2 * Math.PI) / sides
      return `${(10 + rr * Math.cos(a)).toFixed(2)},${(10 + rr * Math.sin(a) + (f === 1 ? r * 0.18 : 0)).toFixed(2)}`
    }).join(" ")
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className="shrink-0" aria-hidden>
      {f === 0 ? <circle cx="10" cy="10" r="7" fill={color} /> : <polygon points={poly(7)} fill={color} />}
      {habit && (f === 0 ? <circle cx="10" cy="10" r="3.5" fill="none" stroke="#fff" strokeWidth="1.4" /> : <polygon points={poly(3.5)} fill="none" stroke="#fff" strokeWidth="1.4" />)}
    </svg>
  )
}

function useTicker(active: boolean, ms: number, steps: number, hold = 0) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!active) return
    let n = 0
    setI(0)
    let t: ReturnType<typeof setTimeout>
    const step = () => {
      n = n + 1 > steps ? 0 : n + 1
      setI(n)
      t = setTimeout(step, n === steps ? hold || ms : ms)
    }
    t = setTimeout(step, ms)
    return () => clearTimeout(t)
  }, [active, ms, steps, hold])
  return i
}

// Сцена 1: выполнение задач → опыт → новый уровень.
const XP_TASKS = [
  { t: "Сдать лабораторную", f: 3, xp: 50 },
  { t: "Пробежка 3 км", f: 2, xp: 25, habit: true },
  { t: "Прочитать 20 страниц", f: 1, xp: 10, habit: true },
  { t: "Выпить воды", f: 0, xp: 5 },
]
const BASE_XP = 760

export function XpScene({ active }: { active: boolean }) {
  const done = useTicker(active, 1100, XP_TASKS.length, 2600)
  const xp = BASE_XP + XP_TASKS.slice(0, done).reduce((a, x) => a + x.xp, 0)
  const lp = getLevelProgress(xp)
  const levelUp = lp.currentLevel > getLevelProgress(BASE_XP).currentLevel

  return (
    <div className="w-full max-w-[420px] mx-auto flex flex-col gap-3">
      <div className="rounded-[28px] p-5 bg-white" style={{ boxShadow: "0 20px 60px -25px rgba(153,87,255,.45), 0 0 0 1px rgba(29,29,34,.05)" }}>
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-[17px] font-semibold text-[#1D1D22]">Уровень {lp.currentLevel}</span>
          <span className="text-[14px] text-[#8E8E96] tabular-nums">
            {(xp - lp.currentLevelXP).toLocaleString("ru-RU")} / {lp.xpNeeded.toLocaleString("ru-RU")} XP
          </span>
        </div>
        <div className="h-3 rounded-full overflow-hidden" style={{ background: "#E5D5FF" }}>
          <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${lp.progressPercent}%`, background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)" }} />
        </div>
        <div className={"overflow-hidden transition-all duration-500 " + (levelUp ? "max-h-12 mt-3 opacity-100" : "max-h-0 opacity-0")}>
          <div className="rounded-full px-4 py-2 text-[13px] font-semibold text-white text-center" style={{ background: "#9957FF" }}>
            Новый уровень! Граф стал ярче
          </div>
        </div>
      </div>

      <div className="rounded-[28px] p-2 bg-white" style={{ boxShadow: "0 20px 60px -25px rgba(29,29,34,.18), 0 0 0 1px rgba(29,29,34,.05)" }}>
        {XP_TASKS.map((x, i) => {
          const on = i < done
          return (
            <div key={x.t} className="relative flex items-center gap-3 px-3 py-3.5">
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 shrink-0"
                style={on ? { background: "#9957FF", transform: "scale(1)" } : { border: "2px solid #D4B9FF" }}
              >
                {on && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.3 2.3 4.7-5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
              <span className={"flex-1 text-[15px] transition-colors duration-300 " + (on ? "text-[#8E8E96] line-through" : "text-[#1D1D22]")}>{x.t}</span>
              <Shape f={x.f} habit={x.habit} />
              <span className="w-[62px] text-right text-[13px] font-semibold tabular-nums text-[#9957FF]">+{x.xp} XP</span>
              {on && i === done - 1 && (
                <span key={done} className="absolute right-4 -top-1 text-[14px] font-bold text-[#9957FF] animate-float-up pointer-events-none">+{x.xp} XP</span>
              )}
            </div>
          )
        })}
      </div>
      <div className="flex justify-center gap-4 text-[12px] text-[#8E8E96]">
        <span className="flex items-center gap-1"><Shape f={0} size={14} />+5</span>
        <span className="flex items-center gap-1"><Shape f={1} size={14} />+10</span>
        <span className="flex items-center gap-1"><Shape f={2} size={14} />+25</span>
        <span className="flex items-center gap-1"><Shape f={3} size={14} />+50</span>
      </div>
    </div>
  )
}

const frame = "relative w-full h-full rounded-[32px] overflow-hidden bg-white"
const frameStyle = { boxShadow: "0 30px 80px -30px rgba(153,87,255,.45), 0 0 0 1px rgba(29,29,34,.06)" }

// Сцена 2: граф растёт день за днём, яркость узла — опыт за день.
const GROW_DAYS = 42
export function GrowScene({ active }: { active: boolean }) {
  const data = useMemo(() => demoPersonal({ seed: 5, days: GROW_DAYS, nickname: "you", activity: 0.85 }), [])
  const day = useTicker(active, 230, GROW_DAYS, 2800)
  const g = useMemo(() => grownUntil(data, active ? Math.max(1, day) : GROW_DAYS), [data, day, active])
  const model = useMemo(() => buildPersonal(g, ALL, true), [g])
  const xp = g.items.reduce((a, x) => a + x.xp, 0)

  return (
    <div className={frame} style={frameStyle}>
      <div className="absolute inset-0 pointer-events-none">
        <GraphCanvas cacheKey="landing-grow" model={model} dark={false} bg="#ffffff" padTop={70} padBottom={60} />
      </div>
      <div className="absolute top-4 left-4 right-4 flex justify-between pointer-events-none">
        <div className="rounded-[16px] px-3.5 py-2 bg-white/90" style={{ boxShadow: "0 0 0 1px rgba(29,29,34,.06)" }}>
          <p className="text-[11px] text-[#8E8E96]">день роста</p>
          <p className="text-[18px] font-semibold text-[#1D1D22] tabular-nums leading-tight">{Math.max(1, active ? day : GROW_DAYS)}</p>
        </div>
        <div className="rounded-[16px] px-3.5 py-2 bg-white/90 text-right" style={{ boxShadow: "0 0 0 1px rgba(29,29,34,.06)" }}>
          <p className="text-[11px] text-[#8E8E96]">опыт</p>
          <p className="text-[18px] font-semibold text-[#9957FF] tabular-nums leading-tight">{xp.toLocaleString("ru-RU")} XP</p>
        </div>
      </div>
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center gap-2 text-[12px] text-[#8E8E96] pointer-events-none">
        <span>мало XP</span>
        <span className="h-2 w-28 rounded-full" style={{ background: "linear-gradient(90deg,#ffffff,#9957FF)", boxShadow: "0 0 0 1px rgba(153,87,255,.3)" }} />
        <span>много XP</span>
      </div>
    </div>
  )
}

// Сцена 3: три отдельных графа объединяются в клан с общим цветом.
export function ClanScene({ active }: { active: boolean }) {
  const clan = useMemo(() => demoClan(), [])
  const phase = useTicker(active, 3200, 1)
  const merged = active && phase === 1
  const model = useMemo<GraphModel>(() => {
    const full = buildClan(clan, ALL)
    if (merged) return full
    const colorOf = (id: string) => {
      const i = id.startsWith("u") ? +id.slice(1) : +id.split(":")[0]
      return clan.members[i]?.user.color ?? "#9957FF"
    }
    return {
      draggable: true,
      nodes: full.nodes.filter(n => n.id !== "c").map(n => ({ ...n, color: colorOf(n.id), p: n.p === "c" ? undefined : n.p })),
      links: full.links.filter(l => l.a !== "c" && l.b !== "c"),
    }
  }, [clan, merged])

  return (
    <div className={frame} style={frameStyle}>
      <div className="absolute inset-0 pointer-events-none">
        <GraphCanvas cacheKey="landing-clan" model={model} dark={false} bg="#ffffff" padTop={70} padBottom={70} />
      </div>
      <div className="absolute top-4 left-0 right-0 flex justify-center pointer-events-none">
        <div className="rounded-full px-4 py-2 bg-white/95 text-[13px] font-medium transition-colors duration-500" style={{ boxShadow: "0 0 0 1px rgba(29,29,34,.06)", color: merged ? clan.color : "#8E8E96" }}>
          {merged ? `Клан «${clan.name}»: один граф, один цвет` : "Три друга — три отдельных графа"}
        </div>
      </div>
      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 pointer-events-none">
        {clan.members.map(m => (
          <div key={m.user.id} className="flex items-center gap-1.5 rounded-full pl-1 pr-3 py-1 bg-white/95" style={{ boxShadow: "0 0 0 1px rgba(29,29,34,.06)" }}>
            <span className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[11px] font-semibold transition-colors duration-500" style={{ background: merged ? clan.color : m.user.color }}>
              {m.user.nickname[0].toUpperCase()}
            </span>
            <span className="text-[12px] text-[#1D1D22]">@{m.user.nickname}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
