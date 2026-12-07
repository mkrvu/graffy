'use client'

import { useMemo, useRef, useState } from "react"
import GraphCanvas, { GraphCanvasHandle } from "@/components/graph/GraphCanvas"
import { buildPersonal, dayLabel, monthLabel } from "@/lib/graph/build"
import { GNode, GraphToggles } from "@/lib/graph/types"
import { demoPersonal } from "./demoData"

const DIFF = ["Пустяк", "Легко", "Средне", "Сложно"]

// Живой демо-граф: та же раскладка и физика, что в приложении, на демо-данных.
export function HeroGraph() {
  const data = useMemo(() => demoPersonal(), [])
  const [tg, setTg] = useState<GraphToggles>({ t: true, h: true, d: true, m: true })
  const [sel, setSel] = useState<GNode | null>(null)
  const ref = useRef<GraphCanvasHandle>(null)
  const model = useMemo(() => buildPersonal(data, tg, true), [data, tg])
  const p = sel?.payload

  const chip = (k: "t" | "h" | "d", label: string) => (
    <button
      onClick={() => setTg(s => ({ ...s, [k]: !s[k] }))}
      aria-pressed={tg[k]}
      className="h-8 px-3 rounded-full text-[13px] font-medium transition-colors"
      style={tg[k] ? { background: "#9957FF", color: "#fff" } : { background: "#F5F5F5", color: "#8E8E96" }}
    >
      {label}
    </button>
  )

  return (
    <div
      className="relative w-full h-[420px] sm:h-[520px] rounded-[32px] overflow-hidden"
      style={{ background: "#fff", boxShadow: "0 30px 80px -30px rgba(153,87,255,.45), 0 0 0 1px rgba(29,29,34,.06)" }}
    >
      <GraphCanvas
        ref={ref}
        cacheKey="landing-hero"
        model={model}
        dark={false}
        bg="#ffffff"
        wheel="modifier"
        padTop={64}
        padBottom={70}
        onSelect={setSel}
      />

      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex gap-1.5 pointer-events-auto">
          {chip("t", "Задачи")}
          {chip("h", "Привычки")}
          {chip("d", "Дни")}
        </div>
        <button
          onClick={() => ref.current?.fit()}
          className="w-8 h-8 rounded-full flex items-center justify-center pointer-events-auto"
          style={{ background: "#F5F5F5", color: "#8E8E96" }}
          aria-label="Показать весь граф"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>

      {p ? (
        <div className="absolute left-3 right-3 bottom-3 rounded-[20px] p-3.5 animate-slide-up" style={{ background: "rgba(255,255,255,.96)", boxShadow: "0 8px 30px rgba(29,29,34,.12)" }}>
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              {p.kind === "item" && (
                <>
                  <p className="text-[15px] font-semibold text-[#1D1D22] truncate">{p.item.title}</p>
                  <p className="text-[12px] text-[#8E8E96]">
                    {p.item.kind === "t" ? "Задача" : "Привычка"} · {DIFF[p.item.difficulty]} · {dayLabel(p.item.date)} · <b className="text-[#9957FF]">+{p.item.xp} XP</b>
                  </p>
                </>
              )}
              {(p.kind === "day" || p.kind === "month") && (
                <>
                  <p className="text-[15px] font-semibold text-[#1D1D22]">{p.kind === "day" ? dayLabel(p.date) : monthLabel(p.month)}</p>
                  <p className="text-[12px] text-[#8E8E96]">
                    {p.items.length ? `Выполнено: ${p.items.length} · +${p.xp} XP` : "В этот день ничего не выполнено — узел белый"}
                  </p>
                  {p.kind === "day" && p.items.length > 0 && (
                    <p className="text-[12px] text-[#1D1D22] mt-1 truncate">{p.items.map(i => i.title).join(" · ")}</p>
                  )}
                </>
              )}
              {p.kind === "user" && (
                <>
                  <p className="text-[15px] font-semibold text-[#1D1D22]">@{p.nickname}</p>
                  <p className="text-[12px] text-[#8E8E96]">{data.stats.xp.toLocaleString("ru-RU")} XP · {data.stats.tasks} задач · {data.stats.habits} привычек</p>
                </>
              )}
            </div>
            <button onClick={() => { setSel(null); ref.current?.clearSelection() }} className="w-7 h-7 rounded-full flex items-center justify-center text-[#8E8E96]" aria-label="Закрыть">
              <svg width="12" height="12" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 2l10 10M12 2L2 12" /></svg>
            </button>
          </div>
        </div>
      ) : (
        <p className="absolute left-0 right-0 bottom-3 text-center text-[12px] text-[#8E8E96] pointer-events-none px-4">
          Тяните узлы, нажмите на день или задачу · <span className="hidden sm:inline">Ctrl + колесо</span><span className="sm:hidden">щипок</span> — масштаб
        </p>
      )}
    </div>
  )
}
