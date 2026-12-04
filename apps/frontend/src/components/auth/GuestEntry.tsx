"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/stores/authStore"

// Кнопка «Гостевой вход» с подсказкой — на экранах входа и регистрации.
export function GuestEntry() {
  const router = useRouter()
  const guest = useAuthStore(s => s.guest)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const go = async () => {
    setBusy(true)
    setErr(null)
    try {
      await guest()
      router.replace("/tasks")
    } catch {
      setErr("Не удалось войти как гость. Попробуйте ещё раз.")
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="w-full font-medium transition-opacity disabled:opacity-60"
        style={{ height: 54, borderRadius: 27, background: "var(--accent-soft, #F3ECFF)", color: "var(--accent)", fontSize: 16 }}
      >
        {busy ? "Готовим демо…" : "Гостевой вход"}
      </button>
      <p className="text-tertiary" style={{ fontSize: 13 }}>
        В гостевом режиме данные не сохраняются
      </p>
      {err && <p className="text-red-400 text-xs">{err}</p>}
    </div>
  )
}
