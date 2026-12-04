import Link from "next/link"
import { GraffLogo } from "@/components/ui/GraffLogo"
import { GuestEntry } from "@/components/auth/GuestEntry"
import { FundFooter } from "@/components/layout/FundFooter"

export const metadata = {
  title: "GRAFFY — трекер задач и привычек с графом продуктивности",
  description:
    "GRAFFY — трекер задач и привычек с геймификацией: опыт и уровни за выполненные дела, бейджи, кланы и граф продуктивности, который растёт с первого дня.",
}

function Shape({ kind }: { kind: "circle" | "triangle" | "square" | "hexagon" }) {
  const c = "#9957FF"
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      {kind === "circle" && <circle cx="11" cy="11" r="8.5" fill={c} />}
      {kind === "triangle" && <polygon points="11,2.5 20,19 2,19" fill={c} />}
      {kind === "square" && <rect x="3" y="3" width="16" height="16" fill={c} />}
      {kind === "hexagon" && <polygon points="11,1.5 19.2,6.25 19.2,15.75 11,20.5 2.8,15.75 2.8,6.25" fill={c} />}
    </svg>
  )
}

// Мини-граф для лендинга: пользователь → месяцы → дни → задачи.
function HeroGraph() {
  const days = [
    [210, 60, 0.9], [250, 95, 0.5], [262, 140, 0.75], [232, 178, 0.25], [190, 196, 0.6],
    [92, 70, 0.35], [60, 108, 0.8], [58, 156, 0.15], [92, 192, 0.55],
  ] as const
  return (
    <svg viewBox="0 0 320 250" className="w-full max-w-[360px]" aria-label="Пример графа продуктивности">
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(0,0,0,.06)" />
        </pattern>
      </defs>
      <rect width="320" height="250" rx="24" fill="url(#grid)" />
      <g stroke="rgba(153,87,255,.35)" strokeWidth="1.6">
        <line x1="160" y1="125" x2="215" y2="125" />
        <line x1="160" y1="125" x2="110" y2="128" />
        {days.slice(0, 5).map(([x, y], i) => <line key={i} x1="215" y1="125" x2={x} y2={y} />)}
        {days.slice(5).map(([x, y], i) => <line key={i} x1="110" y1="128" x2={x} y2={y} />)}
      </g>
      {days.map(([x, y, v], i) => (
        <circle key={i} cx={x} cy={y} r="9" fill={`rgba(153,87,255,${0.15 + v * 0.85})`} stroke="#fff" strokeWidth="1.5" />
      ))}
      <circle cx="215" cy="125" r="17" fill="#9957FF" />
      <circle cx="110" cy="128" r="17" fill="#C9A7FF" />
      <rect x="140" y="105" width="40" height="40" rx="12" fill="#7C35F5" />
      <text x="160" y="131" textAnchor="middle" fontSize="18" fontWeight="600" fill="#fff">G</text>
      <polygon points="286,128 296,145 276,145" fill="#9957FF" />
      <rect x="40" y="40" width="14" height="14" fill="#9957FF" />
      <polygon points="268,40 276,44.5 276,53.5 268,58 260,53.5 260,44.5" fill="#9957FF" />
    </svg>
  )
}

const FEATURES: { title: string; text: string }[] = [
  { title: "Граф продуктивности", text: "Главная фишка GRAFFY: граф растёт с первого дня. Месяцы, дни и выполненные дела — узлы, а чем больше опыта за день, тем ярче узел. Граф можно двигать, приближать и раскрывать любой узел." },
  { title: "Задачи", text: "Личные и групповые задачи со сложностью, сферой, дедлайном и ответственным. Просроченное подсвечивается красным." },
  { title: "Привычки", text: "Повторяемые цели вроде «пробежать 1 км ежедневно», неделя на карточке, отметка дня одним нажатием и чек-листы для составных привычек." },
  { title: "Опыт и уровни", text: "За каждое выполненное дело — XP по сложности, уровни, стрики и бейджи. Лимиты в день защищают от накрутки." },
  { title: "Кланы и общая карта", text: "Объединяйтесь с друзьями: участники клана видят задачи друг друга, а графы всех пользователей собираются на общей карте." },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-app" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
      <div className="max-w-lg mx-auto bg-card min-h-screen flex flex-col" style={{ borderRadius: "0 0 0 0" }}>
        <header className="flex items-center justify-between px-6 pt-8">
          <GraffLogo className="h-[38px]" />
          <Link href="/login" className="text-accent font-medium" style={{ fontSize: 15 }}>
            Войти
          </Link>
        </header>

        <section className="px-6 pt-10 flex flex-col items-center text-center gap-5">
          <h1 className="text-primary font-semibold leading-tight" style={{ fontSize: 30 }}>
            Трекер задач и привычек, в котором растёт ваш граф
          </h1>
          <p className="text-tertiary" style={{ fontSize: 15, maxWidth: 360 }}>
            GRAFFY превращает выполненные дела в опыт, уровни и живой граф продуктивности. Для студентов, активных
            людей и небольших команд.
          </p>
          <HeroGraph />
          <div className="flex items-center gap-4 text-tertiary" style={{ fontSize: 12 }}>
            <span className="flex items-center gap-1.5"><Shape kind="circle" />Пустяк +5</span>
            <span className="flex items-center gap-1.5"><Shape kind="triangle" />Лёгкая +10</span>
            <span className="flex items-center gap-1.5"><Shape kind="square" />Средняя +25</span>
            <span className="flex items-center gap-1.5"><Shape kind="hexagon" />Сложная +50</span>
          </div>
          <div className="w-full flex flex-col gap-3 mt-2" style={{ maxWidth: 387 }}>
            <Link
              href="/register"
              className="w-full flex items-center justify-center text-white font-medium"
              style={{ height: 62, borderRadius: 31, background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)", fontSize: 18 }}
            >
              Начать бесплатно
            </Link>
            <GuestEntry />
          </div>
        </section>

        <section className="px-6 pt-12 flex flex-col gap-4">
          <h2 className="text-primary font-semibold" style={{ fontSize: 22 }}>Что умеет GRAFFY</h2>
          {FEATURES.map(f => (
            <div key={f.title} className="rounded-3xl p-5" style={{ background: "var(--card-bg-2)" }}>
              <h3 className="text-primary font-semibold mb-1.5" style={{ fontSize: 17 }}>{f.title}</h3>
              <p className="text-tertiary leading-snug" style={{ fontSize: 14 }}>{f.text}</p>
            </div>
          ))}
          <p className="text-tertiary text-center" style={{ fontSize: 13 }}>
            Работает в браузере на компьютере и телефоне — сайт можно добавить на главный экран.
          </p>
        </section>

        <FundFooter className="mt-10 pb-10" />
      </div>
    </div>
  )
}
