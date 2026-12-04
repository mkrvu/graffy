"use client"

import { Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuthStore } from "@/stores/authStore"
import { RegisterScreen } from "@/components/auth"

const REF_KEY = "graffy_ref"

function RegisterInner() {
  const router = useRouter()
  const params = useSearchParams()
  const { register, isLoading, error, clearError } = useAuthStore()

  // Реферальный код из ссылки ?ref=CODE — запоминаем, чтобы не потерять при переходах между входом и регистрацией.
  const refFromUrl = params.get("ref")
  if (typeof window !== "undefined" && refFromUrl) {
    try { localStorage.setItem(REF_KEY, refFromUrl) } catch {}
  }

  const handleSubmit = async ({ email, password, rememberMe }: { email: string; password: string; rememberMe: boolean }) => {
    clearError()
    let ref: string | undefined = refFromUrl ?? undefined
    if (!ref) {
      try { ref = localStorage.getItem(REF_KEY) ?? undefined } catch {}
    }
    try {
      await register(email, password, rememberMe, ref)
      try { localStorage.removeItem(REF_KEY) } catch {}
      router.replace("/tasks")
    } catch {}
  }

  return <RegisterScreen onSubmit={handleSubmit} isLoading={isLoading} error={error} />
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterInner />
    </Suspense>
  )
}
