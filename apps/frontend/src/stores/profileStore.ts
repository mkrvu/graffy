import { create } from 'zustand'
import api from '@/lib/api'
import { ProfileStats, Badge, BadgeCategory, BADGE_CATEGORY_INFO, ProfileInsights } from '@/types'

// Бэк отдаёт категорию в PascalCase (Discipline), на фронте — UPPER_SNAKE (DISCIPLINE).
const CATEGORY_FROM_API: Record<string, BadgeCategory> = Object.fromEntries(
  (Object.keys(BADGE_CATEGORY_INFO) as BadgeCategory[]).map(k => [BADGE_CATEGORY_INFO[k].api, k]),
)

function normalizeBadge(b: Badge): Badge {
  const fromApi = CATEGORY_FROM_API[b.category as unknown as string]
  return fromApi ? { ...b, category: fromApi } : b
}

interface ProfileState {
  stats: ProfileStats | null
  insights: ProfileInsights | null
  badges: Badge[]
  isLoading: boolean
  error: string | null
  fetchProfile: () => Promise<void>
  fetchInsights: (days?: number) => Promise<void>
  fetchBadges: () => Promise<void>
  uploadAvatar: (file: File) => Promise<string>
  uploadCover: (file: File) => Promise<string>
  clearError: () => void
}

const upload = async (path: string, file: File) => {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post<{ avatarUrl: string }>(path, form, { headers: { 'Content-Type': undefined } })
  return data.avatarUrl
}

export const useProfileStore = create<ProfileState>((set) => ({
  stats: null,
  insights: null,
  badges: [],
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    set({ isLoading: true })
    try {
      const [statsRes, badgesRes] = await Promise.all([
        api.get<ProfileStats>('/profile/stats'),
        api.get<Badge[]>('/badges'),
      ])
      set({ stats: statsRes.data, badges: badgesRes.data.map(normalizeBadge), isLoading: false })
    } catch {
      set({ error: 'Не удалось загрузить профиль', isLoading: false })
    }
  },

  fetchInsights: async (days = 30) => {
    try {
      const { data } = await api.get<ProfileInsights>('/profile/insights', { params: { days } })
      set({ insights: data })
    } catch {
      set({ error: 'Не удалось загрузить статистику' })
    }
  },

  fetchBadges: async () => {
    try {
      const { data } = await api.get<Badge[]>('/badges')
      set({ badges: data.map(normalizeBadge) })
    } catch {
      set({ error: 'Не удалось загрузить значки' })
    }
  },

  uploadAvatar: file => upload('/profile/me/avatar', file),
  uploadCover: file => upload('/profile/me/cover', file),

  clearError: () => set({ error: null }),
}))
