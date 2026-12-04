"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { GRAPH_COLORS } from "@/lib/palette"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/stores/authStore"
import { useThemeStore } from "@/stores/themeStore"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { BackTo, Toggle } from "@/components"

type FormValues = {
  name: string
  username: string
  bio: string
  city: string
}

function ChevronRight() {
  return (
    <svg width="5" height="11" viewBox="0 0 5 11" fill="none" aria-hidden>
      <path d="M1 1l3 4.5L1 10" stroke="#A7A5A6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Divider() {
  return <div className="w-full h-px bg-settings-divider" />
}

function SettingsRow({
  label,
  right,
  onClick,
  disabled,
}: {
  label: string
  right: React.ReactNode
  onClick?: () => void
  disabled?: boolean
}) {
  const isButton = Boolean(onClick) && !disabled
  const Wrapper = isButton ? "button" : "div"
  return (
    <Wrapper
      onClick={isButton ? onClick : undefined}
      className={cn(
        "flex items-center justify-between w-full py-[15px] px-8 rounded-xl",
        disabled && "opacity-40 cursor-not-allowed",
      )}
    >
      <span className="text-sm font-semibold text-primary">{label}</span>
      {right}
    </Wrapper>
  )
}

const inputClass = cn(
  "w-full bg-input border border-input rounded-[16.62px]",
  "py-[17px] px-[22px]",
  "text-primary font-medium text-sm",
  "placeholder:text-tertiary",
  "outline-none focus:border-accent",
)

export function ProfileSettings() {
  const { user, updateUser, logout } = useAuthStore()
  const { theme, setTheme } = useThemeStore()
  const [copied, setCopied] = useState(false)
  const [colorError, setColorError] = useState<string | null>(null)
  const router = useRouter()
  const isDark = theme === "dark"

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    mode: "onChange",
    defaultValues: {
      name: user?.name ?? "",
      username: user?.username ?? "",
      bio: user?.bio ?? "",
      city: user?.city ?? "",
    },
  })

  if (!user) return null

  const onSubmit = async (values: FormValues) => {
    try {
      const { data } = await api.put<{ nickname: string; avatarUrl?: string; bio?: string; city?: string }>(
        "/profile/me",
        { nickname: values.username, name: values.name.trim(), bio: values.bio, city: values.city },
      )
      updateUser({
        ...user,
        name: values.name.trim() || undefined,
        username: data.nickname,
        avatarUrl: data.avatarUrl,
        bio: data.bio || undefined,
        city: data.city || undefined,
      })
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } }
      setError("root", { message: err?.response?.data?.error ?? "Ошибка сохранения" })
    }
  }

  // Тема хранится у пользователя на сервере, чтобы совпадать на всех устройствах.
  const changeTheme = (dark: boolean) => {
    setTheme(dark ? "dark" : "light")
    updateUser({ ...user, darkTheme: dark })
    api.put("/profile/me", { darkTheme: dark }).catch(() => {})
  }

  const changeColor = async (color: string) => {
    const prev = user.graphColor
    setColorError(null)
    updateUser({ ...user, graphColor: color })
    try {
      await api.put("/profile/me", { graphColor: color })
    } catch {
      updateUser({ ...user, graphColor: prev })
      setColorError("Не удалось сохранить цвет")
    }
  }

  const refLink = user.referralCode && typeof window !== "undefined" ? `${window.location.origin}/register?ref=${user.referralCode}` : null
  const copyRef = async () => {
    if (!refLink) return
    try {
      if (navigator.share) await navigator.share({ title: "GRAFFY", text: "Расти вместе со мной в GRAFFY", url: refLink })
      else await navigator.clipboard.writeText(refLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const handleLogout = async () => {
    await logout()
    router.replace("/login")
  }

  return (
    <div className="w-full flex flex-col gap-8 py-4 pl-[21px] pr-[22px]">
      <BackTo onClickFn={() => router.back()} />

      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-4">
          <span className="text-sm font-semibold text-tertiary">Профиль</span>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <input {...register("name", { maxLength: { value: 40, message: "Максимум 40 символов" } })} placeholder="Имя" className={inputClass} />
              {errors.name && <p className="text-red-500 text-sm font-semibold px-2">⚠ {errors.name.message}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <input
                {...register("username", {
                  required: "Никнейм обязателен",
                  minLength: { value: 5, message: "Минимум 5 символов" },
                  maxLength: { value: 20, message: "Максимум 20 символов" },
                  pattern: {
                    value: /^[a-z]+$/,
                    message: "Только маленькие латинские буквы, без цифр и спецсимволов",
                  },
                })}
                placeholder="@username"
                className={cn(inputClass, errors.username && "border-red-400")}
              />
              {errors.username && (
                <p className="text-red-500 text-sm font-semibold px-2">⚠ {errors.username.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <input {...register("bio")} placeholder="Описание" className={inputClass} />
            </div>

            <div className="flex flex-col gap-1">
              <input {...register("city")} placeholder="Город" className={inputClass} />
            </div>

            {errors.root && <p className="text-red-400 text-xs px-2">{errors.root.message}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "w-full py-[17px] rounded-[16.62px]",
                "bg-accent text-white text-sm font-semibold",
                "disabled:opacity-60 transition-opacity duration-150",
              )}
            >
              {isSubmitting ? "Сохранение…" : "Сохранить"}
            </button>
          </form>
        </section>

        <section className="flex flex-col gap-4">
          <span className="text-sm font-semibold text-tertiary">Настройки</span>

          <div className="flex flex-col gap-2">
            <SettingsRow label="Тёмная тема" right={<Toggle value={isDark} onChange={changeTheme} />} />

            <Divider />

            <SettingsRow
              label="Сферы"
              right={<ChevronRight />}
              onClick={() => router.push("/profile/settings/spheres")}
            />

            <Divider />

            <SettingsRow label="Клан" right={<ChevronRight />} onClick={() => router.push("/profile/clan")} disabled={user.isGuest} />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <span className="text-sm font-semibold text-tertiary">Цвет графа</span>
          <div className="grid grid-cols-10 gap-2 px-1" role="radiogroup" aria-label="Цвет графа">
            {GRAPH_COLORS.map(c => {
              const on = (user.graphColor ?? "#9957FF").toLowerCase() === c.toLowerCase()
              return (
                <button
                  key={c}
                  role="radio"
                  aria-checked={on}
                  aria-label={c}
                  onClick={() => changeColor(c)}
                  className="aspect-square rounded-full flex items-center justify-center transition-transform active:scale-90"
                  style={{ background: c, boxShadow: on ? `0 0 0 2px var(--bg), 0 0 0 4px ${c}` : undefined }}
                >
                  {on && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                      <path d="M2.5 6.2l2.3 2.3 4.7-5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
          <p className="text-[12px] text-tertiary px-1">В клане граф окрашивается в цвет клана.</p>
          {colorError && <p className="text-red-400 text-xs px-1">{colorError}</p>}
        </section>

        {refLink && (
          <section className="flex flex-col gap-3">
            <span className="text-sm font-semibold text-tertiary">Пригласить друга</span>
            <p className="text-[13px] text-secondary px-1">
              Друг по вашей ссылке сразу попадёт в ваш клан. Если клана нет — мы создадим его с вашим ником.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0 h-[48px] px-4 rounded-[18px] flex items-center text-[13px] text-secondary truncate" style={{ background: "var(--filter-btn-bg)" }}>
                <span className="truncate">{refLink}</span>
              </div>
              <button onClick={copyRef} className="h-[48px] px-5 rounded-full bg-accent text-white text-sm font-semibold shrink-0">
                {copied ? "Готово" : "Поделиться"}
              </button>
            </div>
          </section>
        )}

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm font-semibold text-tertiary hover:text-red-400 transition-colors duration-150 self-start"
        >
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" aria-hidden>
            <path
              d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Выйти
        </button>
      </div>
    </div>
  )
}
