"use client"

import { useAuthStore } from "@/stores/authStore"

// Плашка гостевого режима — только над прогресс-баром на экранах «Задачи» и «Привычки».
export function GuestBanner() {
  const isGuest = useAuthStore(s => s.user?.isGuest)
  if (!isGuest) return null
  return (
    <div
      className="w-full text-center font-medium mb-3"
      style={{ background: "var(--accent-soft, #F3ECFF)", color: "var(--accent)", fontSize: 12, padding: "7px 10px", borderRadius: 12 }}
    >
      Гостевой режим: данные не сохраняются
    </div>
  )
}
