import Link from "next/link"
import { GraffLogo } from "@/components/ui/GraffLogo"
import { GuestEntry } from "@/components/auth/GuestEntry"
import { FundFooter } from "@/components/layout/FundFooter"
import { HeroGraph } from "@/components/landing/HeroGraph"
import { LandingSteps } from "@/components/landing/LandingSteps"

export const metadata = {
  title: "GRAFFY — визуальный трекер задач и привычек",
  description:
    "Прокачивайте профиль через продуктивность, как игрового персонажа: XP и уровни за выполненные задачи и привычки, живой граф продуктивности и кланы с друзьями.",
}

const cta = { height: 62, borderRadius: 31, background: "linear-gradient(90deg,#D4B9FF,#9B5BFE)" }

export default function Landing() {
  return (
    // Лендинг всегда светлый, независимо от темы приложения.
    <div className="theme-light min-h-screen bg-white text-[#1D1D22]" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md" style={{ borderBottom: "1px solid rgba(29,29,34,.06)" }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" aria-label="GRAFFY">
            <GraffLogo className="h-[26px] sm:h-[32px] w-auto" />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-6">
            <a href="#features" className="hidden sm:block text-[15px] text-[#1D1D22] hover:text-[#9957FF] transition-colors">Возможности</a>
            <Link href="/login" className="text-[15px] font-medium text-[#1D1D22] hover:text-[#9957FF] transition-colors px-2">Войти</Link>
            <Link href="/register" className="h-10 px-4 sm:px-5 rounded-full flex items-center text-white text-[14px] sm:text-[15px] font-medium" style={{ background: "#9957FF" }}>
              <span className="sm:hidden">Начать</span>
              <span className="hidden sm:inline">Начать бесплатно</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Блок 1 */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-16 lg:pt-20 pb-10 grid lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-14 items-center">
        <div className="flex flex-col gap-5 sm:gap-6 text-center lg:text-left items-center lg:items-start">
          <h1 className="font-semibold leading-[1.05] tracking-[-0.02em] text-[40px] sm:text-[56px] lg:text-[64px]">
            Визуальный трекер задач и{" "}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(90deg,#B98BFF,#9957FF)" }}>привычек</span>
          </h1>
          <p className="text-[#8E8E96] text-[18px] sm:text-[21px] leading-snug max-w-[480px]">
            Прокачивайте профиль через продуктивность, как игрового персонажа
          </p>
          <div className="w-full max-w-[387px] flex flex-col gap-3 mt-1">
            <Link href="/register" className="w-full flex items-center justify-center text-white font-medium text-[18px]" style={cta}>
              Начать бесплатно
            </Link>
            <GuestEntry />
          </div>
        </div>
        <HeroGraph />
      </section>

      {/* Блоки 2–4 */}
      <LandingSteps />

      {/* Финальный призыв */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <div className="rounded-[36px] px-6 py-12 sm:py-16 text-center flex flex-col items-center gap-5" style={{ background: "linear-gradient(135deg,#F3ECFF,#E5D5FF)" }}>
          <h2 className="font-semibold text-[30px] sm:text-[42px] leading-tight tracking-[-0.01em] max-w-[640px]">
            Первый узел графа — уже сегодня
          </h2>
          <p className="text-[#8E8E96] text-[16px] sm:text-[18px] max-w-[520px]">
            Работает в браузере на компьютере и телефоне. Регистрация за минуту, а гостевой режим — без неё.
          </p>
          <Link href="/register" className="w-full max-w-[320px] flex items-center justify-center text-white font-medium text-[18px]" style={cta}>
            Начать бесплатно
          </Link>
        </div>
      </section>

      <FundFooter className="pb-12" />
    </div>
  )
}
