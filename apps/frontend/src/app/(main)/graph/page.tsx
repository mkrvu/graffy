'use client'

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import api from "@/lib/api"
import { useAuthStore } from "@/stores/authStore"
import { useThemeStore } from "@/stores/themeStore"
import GraphCanvas, { GraphCanvasHandle } from "@/components/graph/GraphCanvas"
import { buildClan, buildGlobal, buildPersonal, dayLabel, monthLabel } from "@/lib/graph/build"
import { ClanGraph, GlobalMap, GNode, GraphItem, GraphToggles, PersonalGraph } from "@/lib/graph/types"

type Tab = "me" | "clan" | "group" | "global"
const TABS: { id: Tab; label: string }[] = [
  { id: "me", label: "Мой граф" },
  { id: "clan", label: "Клан" },
  { id: "group", label: "Группа" },
  { id: "global", label: "Общая карта" },
]
const DIFF = ["Пустяк", "Легко", "Средне", "Сложно"]
const fmt = (n: number) => n.toLocaleString("ru-RU")

function Shape({ f, habit, color = "#9957FF", size = 14 }: { f: number; habit?: boolean; color?: string; size?: number }) {
  const path = (r: number) => {
    const c = 10
    if (f <= 0) return null
    const sides = f === 1 ? 3 : f === 2 ? 4 : 6
    const rot = f === 2 ? Math.PI / 4 : -Math.PI / 2
    const rr = r * (f === 3 ? 1.12 : 1.25)
    return Array.from({ length: sides }, (_, i) => {
      const a = rot + (i * 2 * Math.PI) / sides
      return `${(c + rr * Math.cos(a)).toFixed(2)},${(c + rr * Math.sin(a) + (f === 1 ? r * 0.18 : 0)).toFixed(2)}`
    }).join(" ")
  }
  const outer = path(7), inner = path(3.5)
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className="shrink-0">
      {outer ? <polygon points={outer} fill={color} /> : <circle cx="10" cy="10" r="7" fill={color} />}
      {habit && (inner ? <polygon points={inner} fill="none" stroke="#fff" strokeWidth="1.4" /> : <circle cx="10" cy="10" r="3.5" fill="none" stroke="#fff" strokeWidth="1.4" />)}
    </svg>
  )
}

function Chip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="h-8 px-3 rounded-full text-[13px] font-medium transition-colors"
      style={on ? { background: "var(--accent)", color: "#fff" } : { background: "var(--filter-btn-bg)", color: "var(--fg-secondary)" }}
      aria-pressed={on}
    >
      {label}
    </button>
  )
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col min-w-0">
      <span className="text-[17px] font-semibold text-primary leading-tight tabular-nums">{value}</span>
      <span className="text-[11px] text-tertiary leading-tight">{label}</span>
    </div>
  )
}

function ItemRow({ it, color }: { it: GraphItem; color: string }) {
  const href = it.kind === "t" ? `/tasks/${it.refId}` : "/habits"
  return (
    <Link href={href} className="flex items-center gap-2.5 py-2 border-b last:border-b-0" style={{ borderColor: "var(--task-divider)" }}>
      <Shape f={it.difficulty} habit={it.kind === "h"} color={color} />
      <span className="flex-1 min-w-0 truncate text-[14px] text-primary">{it.title}</span>
      <span className="text-[12px] text-tertiary tabular-nums">{it.xp > 0 ? `+${it.xp} XP` : "0 XP"}</span>
    </Link>
  )
}

export default function GraphPage() {
  const me = useAuthStore(s => s.user)
  const theme = useThemeStore(s => s.theme)
  const dark = theme === "dark"
  const [tab, setTab] = useState<Tab>("me")
  const [tg, setTg] = useState<GraphToggles>({ t: true, h: true, d: true, m: true })
  const [mine, setMine] = useState<PersonalGraph | null>(null)
  const [clan, setClan] = useState<ClanGraph | null | undefined>(undefined)
  const [global, setGlobal] = useState<GlobalMap | null>(null)
  const [other, setOther] = useState<PersonalGraph | null>(null)
  const [sel, setSel] = useState<GNode | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const canvas = useRef<GraphCanvasHandle>(null)

  useEffect(() => {
    setSel(null)
    setErr(null)
    if (tab === "me" && !mine) api.get<PersonalGraph>("/graph/me").then(r => setMine(r.data)).catch(() => setErr("Не удалось загрузить граф"))
    if (tab === "clan" && clan === undefined)
      api.get<ClanGraph>("/graph/clan").then(r => setClan(r.status === 204 || !r.data ? null : r.data)).catch(() => setErr("Не удалось загрузить граф клана"))
    if (tab === "global" && !global) api.get<GlobalMap>("/graph/global").then(r => setGlobal(r.data)).catch(() => setErr("Не удалось загрузить общую карту"))
  }, [tab, mine, clan, global])

  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), 2600)
    return () => clearTimeout(t)
  }, [note])

  const model = useMemo(() => {
    if (other) return buildPersonal(other, tg, false)
    if (tab === "me" && mine) return buildPersonal(mine, tg, true)
    if (tab === "clan" && clan) return buildClan(clan, tg, me?.id)
    if (tab === "global" && global) return buildGlobal(global, me?.id)
    return null
  }, [tab, mine, clan, global, other, tg, me?.id])

  const stats = useMemo(() => {
    if (other) return other.stats
    if (tab === "me") return mine?.stats
    if (tab === "clan" && clan) {
      return clan.members.reduce(
        (a, m) => ({
          xp: a.xp + m.stats.xp, tasks: a.tasks + m.stats.tasks, habits: a.habits + m.stats.habits,
          growthDays: Math.max(a.growthDays, m.stats.growthDays),
          recordStreak: Math.max(a.recordStreak, m.stats.recordStreak), currentStreak: Math.max(a.currentStreak, m.stats.currentStreak),
        }),
        { xp: 0, tasks: 0, habits: 0, growthDays: 0, recordStreak: 0, currentStreak: 0 },
      )
    }
    return undefined
  }, [tab, mine, clan, other])

  const onSelect = useCallback((n: GNode | null) => setSel(n), [])
  const closeSel = () => { setSel(null); canvas.current?.clearSelection() }
  const switchTab = (t: Tab) => { setOther(null); setTab(t) }

  const openUser = async (userId: string, own?: boolean) => {
    closeSel()
    if (own) { switchTab("me"); return }
    try {
      const r = await api.get<PersonalGraph>(`/graph/users/${userId}`)
      setOther(r.data)
    } catch {
      setNote("Граф открыт только участникам одного клана")
    }
  }

  const color = (sel?.color && sel.t === "i") ? sel.color : mine?.user.color || "#9957FF"
  const cacheKey = other ? `user:${other.user.id}` : tab
  const showToggles = tab !== "global" && tab !== "group"
  const empty =
    tab === "group" ? null :
    tab === "clan" && clan === null ? "clan" :
    null

  return (
    <div className="fixed inset-0 z-0">
      <div className="absolute inset-0" style={{ background: "var(--bg)" }}>
        {!empty && tab !== "group" && (
          <GraphCanvas
            ref={canvas}
            cacheKey={cacheKey}
            model={model}
            dark={dark}
            onSelect={onSelect}
            padTop={tab === "global" && !other ? 150 : 250}
            padBottom={100}
            emptyText={tab === "me" && !other ? "Выполните задачу или привычку — граф начнёт расти" : undefined}
          />
        )}
      </div>

      {/* Вкладки */}
      <div className="absolute top-0 inset-x-0 px-4 pt-4 pointer-events-none">
        <div className="flex gap-1 p-1 rounded-full mx-auto w-fit pointer-events-auto overflow-x-auto max-w-full" style={{ background: "var(--nav-solid)" }} role="tablist">
          {TABS.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id && !other}
              onClick={() => switchTab(t.id)}
              className="h-9 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors"
              style={tab === t.id && !other ? { background: "var(--accent)", color: "#fff" } : { color: "var(--fg-secondary)" }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {other && (
          <div className="mt-3 flex justify-center pointer-events-auto">
            <button onClick={() => setOther(null)} className="h-8 px-3 rounded-full text-[13px] font-medium" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
              ← Граф @{other.user.nickname} · назад
            </button>
          </div>
        )}

        {/* Виджет */}
        {tab !== "group" && !empty && (stats || (tab === "global" && global)) && (
          <div className="mt-3 mx-auto max-w-[520px] rounded-[22px] p-3.5 pointer-events-auto shadow-sm" style={{ background: "var(--card-bg)", border: "1px solid var(--border)" }}>
            {tab === "global" && global && !other ? (
              <div className="grid grid-cols-4 gap-2">
                <Stat value={fmt(global.users.length)} label="участников" />
                <Stat value={fmt(global.stats.xp)} label="XP всего" />
                <Stat value={fmt(global.stats.tasks)} label="задач" />
                <Stat value={fmt(global.stats.habits)} label="привычек" />
              </div>
            ) : stats ? (
              <div className="grid grid-cols-3 gap-x-2 gap-y-2.5">
                <Stat value={fmt(stats.xp)} label="XP" />
                <Stat value={fmt(stats.tasks)} label="задач выполнено" />
                <Stat value={fmt(stats.habits)} label="привычек выполнено" />
                <Stat value={fmt(stats.growthDays)} label="дней роста" />
                <Stat value={fmt(stats.recordStreak)} label="рекордный стрик" />
                <Stat value={fmt(stats.currentStreak)} label="текущий стрик" />
              </div>
            ) : null}
            {showToggles && (
              <div className="flex gap-1.5 mt-3 flex-wrap">
                <Chip on={tg.t} label="Задачи" onClick={() => setTg(s => ({ ...s, t: !s.t }))} />
                <Chip on={tg.h} label="Привычки" onClick={() => setTg(s => ({ ...s, h: !s.h }))} />
                <Chip on={tg.d} label="Дни" onClick={() => setTg(s => ({ ...s, d: !s.d }))} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Пустые состояния */}
      {tab === "group" && !other && (
        <div className="absolute inset-0 flex items-center justify-center px-8 text-center pointer-events-none">
          <div className="pointer-events-auto">
            <p className="text-[17px] font-semibold text-primary">Групповые проекты скоро появятся</p>
            <p className="text-[14px] text-tertiary mt-1.5">Здесь будет граф общих задач и привычек группы.</p>
          </div>
        </div>
      )}
      {empty === "clan" && !other && (
        <div className="absolute inset-0 flex items-center justify-center px-8 text-center pointer-events-none">
          <div className="pointer-events-auto">
            <p className="text-[17px] font-semibold text-primary">Вы пока не в клане</p>
            <p className="text-[14px] text-tertiary mt-1.5">
              {me?.isGuest ? "В гостевом режиме кланы недоступны." : "Создайте клан или вступите в него — графы участников объединятся."}
            </p>
            {!me?.isGuest && (
              <Link href="/profile/clan" className="inline-flex mt-4 h-[48px] px-6 items-center rounded-full text-white font-medium" style={{ background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)" }}>
                Перейти к кланам
              </Link>
            )}
          </div>
        </div>
      )}
      {err && <div className="absolute inset-x-0 top-28 pointer-events-none text-center text-[14px] text-tertiary">{err}</div>}

      {/* Кнопка «вписать» */}
      {tab !== "group" && !empty && (
        <button
          onClick={() => canvas.current?.fit()}
          className="absolute right-4 bottom-28 w-11 h-11 rounded-full flex items-center justify-center shadow-sm"
          style={{ background: "var(--card-bg)", border: "1px solid var(--border)", color: "var(--fg-secondary)" }}
          aria-label="Показать весь граф"
          title="Показать весь граф"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      )}

      {note && (
        <div className="absolute inset-x-0 bottom-44 flex justify-center px-6 pointer-events-none">
          <div className="px-4 py-2.5 rounded-full text-[13px] text-white" style={{ background: "#1d1d22" }}>{note}</div>
        </div>
      )}

      {/* Превью узла */}
      {sel?.payload && (
        <div className="absolute inset-x-0 bottom-24 px-4 animate-slide-up">
          <div className="mx-auto max-w-[520px] rounded-[24px] p-4 shadow-lg" style={{ background: "var(--sheet-bg)", border: "1px solid var(--border)" }}>
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                {sel.payload.kind === "user" && (
                  <>
                    <p className="text-[17px] font-semibold text-primary truncate">@{sel.payload.nickname}</p>
                    <p className="text-[13px] text-tertiary">
                      {[sel.payload.level ? `Уровень ${sel.payload.level}` : null, sel.payload.xp != null ? `${fmt(sel.payload.xp)} XP` : null, sel.payload.clanName ? `клан «${sel.payload.clanName}»` : null].filter(Boolean).join(" · ")}
                    </p>
                  </>
                )}
                {sel.payload.kind === "clan" && (
                  <>
                    <p className="text-[17px] font-semibold text-primary truncate">{sel.payload.name}</p>
                    <p className="text-[13px] text-tertiary">Участников: {sel.payload.members}</p>
                  </>
                )}
                {(sel.payload.kind === "month" || sel.payload.kind === "day") && (
                  <>
                    <p className="text-[17px] font-semibold text-primary">{sel.payload.kind === "month" ? monthLabel(sel.payload.month) : dayLabel(sel.payload.date)}</p>
                    <p className="text-[13px] text-tertiary">
                      {sel.payload.items.length ? `Выполнено: ${sel.payload.items.length} · +${fmt(sel.payload.xp)} XP` : "В этот день ничего не выполнено"}
                    </p>
                  </>
                )}
                {sel.payload.kind === "item" && (
                  <>
                    <div className="flex items-center gap-2">
                      <Shape f={sel.payload.item.difficulty} habit={sel.payload.item.kind === "h"} color={color} size={16} />
                      <p className="text-[17px] font-semibold text-primary truncate">{sel.payload.item.title}</p>
                    </div>
                    <p className="text-[13px] text-tertiary mt-0.5">
                      {sel.payload.item.kind === "t" ? "Задача" : "Привычка"} · {DIFF[sel.payload.item.difficulty] ?? ""} · {dayLabel(sel.payload.item.date)} · {sel.payload.item.xp > 0 ? `+${sel.payload.item.xp} XP` : "0 XP"}
                    </p>
                  </>
                )}
              </div>
              <button onClick={closeSel} className="w-8 h-8 rounded-full flex items-center justify-center text-tertiary" aria-label="Закрыть">
                <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 2l10 10M12 2L2 12" /></svg>
              </button>
            </div>

            {(sel.payload.kind === "month" || sel.payload.kind === "day") && sel.payload.items.length > 0 && (
              <div className="mt-2 max-h-[180px] overflow-y-auto">
                {sel.payload.items.slice(0, 40).map(it => <ItemRow key={it.id} it={it} color={sel.color} />)}
              </div>
            )}

            {sel.payload.kind === "item" && (
              <Link
                href={sel.payload.item.kind === "t" ? `/tasks/${sel.payload.item.refId}` : "/habits"}
                className="mt-3 h-[48px] rounded-full flex items-center justify-center text-white font-medium"
                style={{ background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)" }}
              >
                Раскрыть
              </Link>
            )}
            {sel.payload.kind === "user" && (
              <button
                onClick={() => sel.payload?.kind === "user" && openUser(sel.payload.userId, sel.payload.own)}
                className="mt-3 w-full h-[48px] rounded-full flex items-center justify-center text-white font-medium"
                style={{ background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)" }}
              >
                Раскрыть
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
