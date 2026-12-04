"use client"

import { useEffect, useState } from "react"
import { useAuthStore } from "@/stores/authStore"
import { useProfileStore } from "@/stores/profileStore"
import { ProfileHeader, BadgesTab, StatsPills, StatsTab } from "./_components"
import { XPBar } from "@/components"

type Tab = "stats" | "badges"

export default function ProfilePage() {
  const { user } = useAuthStore()
  const { stats, badges, insights, fetchProfile, fetchInsights } = useProfileStore()
  const [tab, setTab] = useState<Tab>("stats")

  useEffect(() => {
    fetchProfile()
    fetchInsights()
  }, [fetchProfile, fetchInsights])

  if (!user) return null

  return (
    <div className="px-5 pt-4 flex flex-col gap-4">
      <ProfileHeader />
      <div className="flex flex-col gap-6 mt-2">
        <XPBar user={user} />
        {stats && <StatsPills stats={stats} />}
      </div>

      <div className="mt-4 p-3 bg-[var(--filter-btn-bg)] flex flex-col gap-3 rounded-[20px]">
        <div className="flex gap-2" role="tablist">
          {(["stats", "badges"] as Tab[]).map(t => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={
                "flex-1 py-3 rounded-full text-sm font-medium transition-colors " +
                (tab === t ? "bg-accent text-white" : "bg-card-2 text-secondary")
              }
            >
              {t === "stats" ? "Статистика" : "Достижения"}
            </button>
          ))}
        </div>

        {tab === "stats" ? <StatsTab insights={insights} /> : <BadgesTab badges={badges} progress={insights?.progress} />}
      </div>
    </div>
  )
}
