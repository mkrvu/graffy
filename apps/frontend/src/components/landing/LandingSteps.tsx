'use client'

import { useEffect, useRef, useState } from "react"
import { ClanScene, GrowScene, XpScene } from "./Scenes"

const STEPS = [
  {
    title: "Получайте XP за каждое дело",
    text: "Пустяк — +5, лёгкая — +10, средняя — +25, сложная — +50. Опыт копится в уровни, стрики и бейджи, как у игрового персонажа.",
  },
  {
    title: "Смотрите, как растёт ваш граф",
    text: "Каждый день — новый узел. Чем больше опыта за день, тем он ярче, а пустые дни остаются белыми. Продуктивность видна с одного взгляда.",
  },
  {
    title: "Собирайте клан из друзей",
    text: "Пригласите друзей по ссылке: графы объединятся в один, окрасятся в цвет клана, а задачи участников будут видны всем — так проще подтягивать друг друга.",
  },
]

// Блоки 2–4: при прокрутке экран «залипает», а сцены сменяют друг друга с анимацией.
export function LandingSteps() {
  const ref = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = ref.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const total = r.height - window.innerHeight
        const p = Math.min(0.999, Math.max(0, -r.top / Math.max(1, total)))
        setActive(Math.floor(p * STEPS.length))
        setVisible(r.top < window.innerHeight && r.bottom > 0)
      })
    }
    on()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
    }
  }, [])

  const goTo = (i: number) => {
    const el = ref.current
    if (!el) return
    const total = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: el.offsetTop + (total * (i + 0.5)) / STEPS.length, behavior: "smooth" })
  }

  const scene = (i: number) => {
    const state = i === active ? "opacity-100 translate-y-0 scale-100" : i < active ? "opacity-0 -translate-y-10 scale-95" : "opacity-0 translate-y-10 scale-95"
    return (
      <div
        key={i}
        className={"absolute inset-0 flex items-center transition-all duration-700 " + state}
        style={{ transitionTimingFunction: "cubic-bezier(.22,1,.36,1)", pointerEvents: i === active ? "auto" : "none" }}
        aria-hidden={i !== active}
      >
        {i === 0 && <XpScene active={visible && active === 0} />}
        {i === 1 && <GrowScene active={visible && active === 1} />}
        {i === 2 && <ClanScene active={visible && active === 2} />}
      </div>
    )
  }

  return (
    <section ref={ref} id="features" className="relative" style={{ height: `${STEPS.length * 100}svh` }}>
      <div className="sticky top-0 h-[100svh] flex items-center">
        <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 grid lg:grid-cols-[1fr_1.1fr] gap-6 lg:gap-16 items-center">
          {/* Тексты */}
          <div className="flex flex-col gap-2 lg:gap-3 pt-16 lg:pt-0">
            <div className="flex gap-1.5 mb-2 lg:hidden">
              {STEPS.map((_, i) => (
                <button key={i} onClick={() => goTo(i)} aria-label={`Шаг ${i + 1}`} className="h-1.5 rounded-full transition-all duration-500" style={{ width: i === active ? 32 : 12, background: i === active ? "#9957FF" : "#E5D5FF" }} />
              ))}
            </div>
            {STEPS.map((s, i) => {
              const on = i === active
              return (
                <button
                  key={s.title}
                  onClick={() => goTo(i)}
                  className={"text-left rounded-[28px] transition-all duration-500 " + (on ? "lg:bg-[#F7F2FF] lg:p-6" : "lg:px-6 lg:py-3 hidden lg:block")}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="hidden lg:flex w-8 h-8 rounded-full items-center justify-center text-[14px] font-semibold shrink-0 transition-colors duration-500"
                      style={on ? { background: "#9957FF", color: "#fff" } : { background: "#F5F5F5", color: "#8E8E96" }}
                    >
                      {i + 1}
                    </span>
                    <h2 className={"font-semibold transition-colors duration-500 text-[26px] sm:text-[32px] lg:text-[26px] leading-tight " + (on ? "text-[#1D1D22]" : "text-[#B9B8BF]")}>{s.title}</h2>
                  </div>
                  <div className={"grid transition-all duration-500 " + (on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                    <p className="overflow-hidden text-[#8E8E96] text-[15px] sm:text-[17px] leading-relaxed lg:pl-11 mt-2 lg:mt-3">{s.text}</p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Сцены */}
          <div className="relative h-[52svh] min-h-[340px] lg:h-[560px]">{STEPS.map((_, i) => scene(i))}</div>
        </div>
      </div>
    </section>
  )
}
