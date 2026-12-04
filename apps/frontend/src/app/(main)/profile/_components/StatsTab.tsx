"use client"

import Link from "next/link"
import { ProfileInsights } from "@/types"
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const fmtDay = (s: string) => {
  const [, m, d] = s.split("-")
  return `${+d}.${m}`
}

function Card({ title, value, hint, color }: { title: string; value: string; hint?: string; color: string }) {
  return (
    <div className="rounded-[18px] p-3.5 flex flex-col gap-1" style={{ background: "var(--card-bg)" }}>
      <span className="text-[12px] font-medium text-tertiary">{title}</span>
      <span className="text-[22px] font-semibold leading-none tabular-nums" style={{ color }}>{value}</span>
      {hint && <span className="text-[11px] text-tertiary">{hint}</span>}
    </div>
  )
}

function Panel({ title, children, legend }: { title: string; children: React.ReactNode; legend?: React.ReactNode }) {
  return (
    <div className="rounded-[18px] p-4" style={{ background: "var(--card-bg)" }}>
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-[14px] font-semibold text-primary">{title}</h3>
        {legend}
      </div>
      {children}
    </div>
  )
}

const tooltip = {
  contentStyle: { background: "var(--sheet-bg)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 },
  labelStyle: { color: "var(--fg)" },
  cursor: { fill: "rgba(153,87,255,0.08)" },
}
const axis = { tick: { fontSize: 10, fill: "#8E8E96" }, axisLine: false, tickLine: false }

export function StatsTab({ insights }: { insights: ProfileInsights | null }) {
  if (!insights) return <div className="py-10 text-center text-tertiary text-sm">Загрузка…</div>
  const data = insights.daily.map(d => ({ ...d, day: fmtDay(d.date) }))
  const activity = Math.round((insights.activityDays / insights.activityWindow) * 100)
  const punct = insights.withDeadline ? Math.round((insights.onTime / insights.withDeadline) * 100) : null
  const maxXp = Math.max(1, ...insights.spheres.map(s => s.xp))

  return (
    <div className="flex flex-col gap-3 animate-fade-in">
      <div className="grid grid-cols-2 gap-2">
        <Card title="Рекордный стрик" value={`${insights.recordStreak}`} hint="дней подряд" color="#F33B55" />
        <Card title="Текущий стрик" value={`${insights.currentStreak}`} hint="дней подряд" color="#F33B55" />
        <Card title="Активность" value={`${activity}%`} hint={`${insights.activityDays} из ${insights.activityWindow} дней`} color="#9957FF" />
        <Card
          title="Пунктуальность"
          value={punct == null ? "—" : `${punct}%`}
          hint={insights.withDeadline ? `${insights.onTime} из ${insights.withDeadline} в срок` : "нет задач с дедлайном"}
          color="#47C3E9"
        />
      </div>

      <Link href="/graph" className="rounded-[18px] p-4 flex items-center gap-3" style={{ background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)" }}>
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden>
          <circle cx="17" cy="17" r="5" fill="#fff" />
          <circle cx="6" cy="8" r="3" fill="#fff" opacity=".85" />
          <circle cx="28" cy="9" r="3.5" fill="#fff" opacity=".85" />
          <circle cx="27" cy="27" r="2.5" fill="#fff" opacity=".85" />
          <path d="M17 17L6 8M17 17l11-8M17 17l10 10" stroke="#fff" strokeWidth="1.4" opacity=".7" />
        </svg>
        <div className="flex-1">
          <p className="text-white font-semibold text-[15px]">Мой граф</p>
          <p className="text-white/80 text-[12px]">Каждый выполненный день — новая ветка</p>
        </div>
        <span className="text-white text-xl">›</span>
      </Link>

      <Panel title="XP за 30 дней">
        <ResponsiveContainer width="100%" height={150}>
          <AreaChart data={data} margin={{ top: 5, right: 4, bottom: 0, left: -28 }}>
            <defs>
              <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9957FF" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#9957FF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" {...axis} interval={6} />
            <YAxis {...axis} allowDecimals={false} />
            <Tooltip {...tooltip} formatter={(v: number) => [`${v} XP`, "Опыт"]} />
            <Area type="monotone" dataKey="xp" stroke="#9957FF" strokeWidth={2} fill="url(#xpFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </Panel>

      <Panel
        title="Задачи и привычки"
        legend={
          <div className="flex gap-3 text-[11px] text-tertiary">
            <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full inline-block" style={{ background: "#9957FF" }} />задачи</span>
            <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full inline-block" style={{ background: "#47C3E9" }} />привычки</span>
          </div>
        }
      >
        <ResponsiveContainer width="100%" height={150}>
          <BarChart data={data} margin={{ top: 5, right: 4, bottom: 0, left: -28 }}>
            <XAxis dataKey="day" {...axis} interval={6} />
            <YAxis {...axis} allowDecimals={false} />
            <Tooltip {...tooltip} />
            <Bar dataKey="tasks" name="Задачи" stackId="a" fill="#9957FF" />
            <Bar dataKey="habits" name="Привычки" stackId="a" fill="#47C3E9" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel title="По сферам">
        {insights.spheres.length === 0 ? (
          <p className="text-[13px] text-tertiary">Пока нет выполненных задач и привычек со сферой.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {insights.spheres.map(s => (
              <div key={s.id ?? s.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-primary font-medium">
                    {s.emoji ? String.fromCodePoint(...s.emoji.split("-").map(h => parseInt(h, 16))) + " " : ""}
                    {s.name}
                  </span>
                  <span className="text-tertiary tabular-nums">{s.tasks + s.habits} · {s.xp} XP</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--filter-btn-bg)" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.max(4, (s.xp / maxXp) * 100)}%`, background: "#9957FF" }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
