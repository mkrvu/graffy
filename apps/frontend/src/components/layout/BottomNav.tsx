"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuthStore } from "@/stores/authStore"

// Нижнее меню: Задачи · Привычки · [Граф] · Профиль. Только иконки, открытый раздел — фиолетовым.
// Граф — главная функция: крупная кнопка по центру. Фон меню отличается от фона страницы.

interface IconProps {
  active: boolean
}

const ON = "#9957FF"
const OFF = "var(--nav-icon-off, #B6B2C2)"

function TasksIcon({ active }: IconProps) {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
      <circle cx="15" cy="15" r="12.5" fill={active ? ON : OFF} />
      <path d="M9.5 15.3l3.6 3.6 7.4-7.6" fill="none" stroke="var(--nav-solid)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Шестерёнка с галочкой.
function HabitsIcon({ active }: IconProps) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden>
      <path
        fill={active ? ON : OFF}
        fillRule="evenodd"
        d="M10.2 1.8h3.6l.6 2.9c.7.3 1.4.7 2 1.2l2.8-1 1.8 3.1-2.2 2c.1.7.1 1.4 0 2.1l2.2 2-1.8 3.1-2.8-1c-.6.5-1.3.9-2 1.2l-.6 2.9h-3.6l-.6-2.9c-.7-.3-1.4-.7-2-1.2l-2.8 1-1.8-3.1 2.2-2c-.1-.7-.1-1.4 0-2.1l-2.2-2 1.8-3.1 2.8 1c.6-.5 1.3-.9 2-1.2z"
      />
      <path d="M8.7 12.2l2.3 2.3 4.4-4.6" fill="none" stroke="var(--nav-solid)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function GraphIcon({ active }: IconProps) {
  const fg = active ? "#fff" : "#fff"
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
      <path d="M8 15L21 8M8 15l13 7" stroke={fg} strokeOpacity=".75" strokeWidth="2" />
      <circle cx="22" cy="7" r="4" fill={fg} opacity=".8" />
      <circle cx="7" cy="15" r="4.8" fill={fg} />
      <circle cx="22" cy="23" r="4" fill={fg} opacity=".8" />
    </svg>
  )
}

function ProfileIcon({ active }: IconProps) {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
      <circle cx="15" cy="9" r="6" fill={active ? ON : OFF} opacity=".6" />
      <ellipse cx="15" cy="23" rx="10" ry="6" fill={active ? ON : OFF} />
    </svg>
  )
}

function AdminIcon({ active }: IconProps) {
  return (
    <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden>
      <path
        d="M15 4l9 3.5V14c0 5.6-3.9 9.6-9 11.5C9.9 23.6 6 19.6 6 14V7.5z"
        fill={active ? ON : OFF}
      />
      <path d="M11 14.5l2.8 2.8 5.2-5.4" fill="none" stroke="var(--nav-solid)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/")
}

function NavLink({ href, label, Icon, pathname }: { href: string; label: string; Icon: (p: IconProps) => JSX.Element; pathname: string }) {
  const active = isActive(pathname, href)
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className="flex-1 flex items-center justify-center h-full transition-transform active:scale-90"
    >
      <Icon active={active} />
    </Link>
  )
}

export function BottomNav() {
  const pathname = usePathname()
  const role = useAuthStore(s => s.user?.role)
  const graphActive = isActive(pathname, "/graph")

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-3 safe-area-bottom pointer-events-none">
      <div
        className="mx-auto relative flex items-center pointer-events-auto"
        style={{
          maxWidth: 400,
          height: 64,
          borderRadius: 22,
          background: "var(--nav-solid)",
          boxShadow: "0 6px 18px rgba(60,30,120,.10), inset 0 -1px 0 var(--nav-border)",
        }}
      >
        <div className="flex flex-1 h-full">
          <NavLink href="/tasks" label="Задачи" Icon={TasksIcon} pathname={pathname} />
          <NavLink href="/habits" label="Привычки" Icon={HabitsIcon} pathname={pathname} />
        </div>

        <div className="relative flex items-center justify-center" style={{ width: 84 }}>
          <Link
            href="/graph"
            aria-label="Граф"
            aria-current={graphActive ? "page" : undefined}
            className="absolute flex items-center justify-center transition-transform active:scale-90"
            style={{
              top: -26,
              width: 64,
              height: 64,
              borderRadius: 22,
              background: graphActive ? "linear-gradient(135deg,#B98CFF,#7C35F5)" : "linear-gradient(135deg,#D4B9FF,#9B5BFE)",
              boxShadow: graphActive
                ? "0 10px 24px rgba(124,53,245,.45), 0 0 0 5px var(--bg)"
                : "0 8px 20px rgba(153,87,255,.30), 0 0 0 5px var(--bg)",
            }}
          >
            <GraphIcon active={graphActive} />
          </Link>
        </div>

        <div className="flex flex-1 h-full">
          <NavLink href="/profile" label="Профиль" Icon={ProfileIcon} pathname={pathname} />
          {role === "ADMIN" && <NavLink href="/admin" label="Админ-панель" Icon={AdminIcon} pathname={pathname} />}
        </div>
      </div>
    </nav>
  )
}
