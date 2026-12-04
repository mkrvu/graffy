export type Role = "USER" | "ADMIN"
export type TaskDifficulty = "TRIVIAL" | "EASY" | "MEDIUM" | "HARD"
export type HabitDifficulty = "TRIVIAL" | "EASY" | "MEDIUM" | "HARD"
export type HabitFrequency = "DAILY" | "WEEKLY" | "MONTHLY"
export type BadgeCategory =
  | "TASK_MASTER"
  | "TERMINATOR"
  | "XP_HUNTER"
  | "DISCIPLINE"
  | "UNSTOPPABLE"
  | "PIONEER"
  | "SOCIAL"
  | "HABIT_MASTER"
  | "IRON_WORD"
  | "HEARTBEAT"

export interface User {
  id: string
  email: string
  username: string
  avatarUrl?: string
  xp: number
  level: number
  // Прогресс уровня считается на бэке (LevelCalculator) и приходит в UserDto.
  xpInLevel: number
  xpForLevel: number
  progressPercent: number
  role: Role
  bio?: string
  city?: string
  createdAt: string
  name?: string
  coverUrl?: string
  graphColor?: string
  darkTheme?: boolean
  isGuest?: boolean
  referralCode?: string
}

export interface Task {
  id: string
  userId: string
  title: string
  description?: string
  difficulty: TaskDifficulty
  xpReward: number
  isCompleted: boolean
  completedAt?: string
  dueDate?: string
  sphereId?: string
  sectionId?: string
  createdAt: string
}

export interface TaskSection {
  id: string
  userId: string
  name: string
  createdAt: string
}

export interface Habit {
  id: string
  userId: string
  sphereId?: string
  title: string
  description?: string
  difficulty: HabitDifficulty
  xpReward: number
  isActive: boolean
  completedToday: boolean
  createdAt: string
  emoji?: string
  frequency: HabitFrequency
  // Цель — поля-пустышки (UI задаёт, логики по ним пока нет).
  goalAmount?: number
  goalUnit?: string
  startDate?: string
  endDate?: string
}

export interface Badge {
  id: string
  code: string
  title: string
  description?: string
  iconUrl?: string
  category: BadgeCategory
  tier: number
  requirement: number
  manualOnly: boolean
  // null/undefined = бейдж не получен; иначе ISO-дата выдачи.
  issuedAt?: string | null
}

export interface DailyStats {
  date: string
  tasksCompleted: number
  habitsCompleted: number
  xpEarned: number
}

export interface ProfileStats {
  totalTasksCompleted: number
  totalHabitsCompleted: number
  currentStreak: number
  longestStreak: number
  totalBadges: number
  activityPercent: number
  totalXpEarned: number
}

export interface StatsResponse {
  today: { tasksCompleted: number; habitsCompleted: number; xpEarned: number }
  yesterday: { tasksCompleted: number; habitsCompleted: number; xpEarned: number }
  weekly: DailyStats[]
}

export interface GraphStats {
  daily: DailyStats[]
  totalXp: number
  currentLevel: number
  levelProgress: number
  xpThisLevel: number
  xpForNextLevel: number
}

export interface TaskCompletionResponse {
  xpReward: number
  isCompleted: boolean
}

export interface HabitCompletionResponse {
  xpReward: number
  completedToday: boolean
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  user: {
    id: string
    email: string
    nickname: string
    avatarUrl?: string
    bio?: string
    city?: string
    graphColor: string
    xp: number
    role: string
    level: number
    xpInLevel: number
    xpForLevel: number
    progressPercent: number
    name?: string
    coverUrl?: string
    darkTheme?: boolean
    isGuest?: boolean
    referralCode?: string
    createdAt?: string
  }
}

export interface AdminStats {
  totalUsers: number
  averageUserActivity: number
  totalCompletedTasks: number
  totalXpEarned: number
}

export interface ClanMember {
  userId: string
  nickname: string
  avatarUrl?: string | null
  city?: string | null
  xp: number
  level: number
  isLeader: boolean
  joinedAt: string
}

export interface ClanStats {
  totalXp: number
  totalCompletedTasks: number
  totalCompletedHabits: number
  activeMembers: number
}

export interface ClanDetails {
  id: string
  name: string
  nickname: string
  color: string
  leaderId: string
  createdAt: string
  members: ClanMember[]
  stats: ClanStats
}

export interface ClanSummary {
  id: string
  name: string
  nickname: string
  color: string
  leaderId: string
  createdAt: string
  memberCount: number
}

export interface ClanInvitePreview {
  clanId: string
  name: string
  nickname: string
  color: string
  memberCount: number
  memberLimit: number
}

export interface AdminUser {
  id: string
  email: string
  nickname: string
  city?: string | null
  xp: number
  role: string
  createdAt: string
  taskCount: number
  habitCount: number
}

export const BADGE_CATEGORY_INFO: Record<BadgeCategory, { name: string; description: string; api: string }> = {
  TASK_MASTER: { name: "Двигатель прогресса", description: "Выполненные задачи", api: "TaskMaster" },
  DISCIPLINE: { name: "Марафонец", description: "Рекордная серия дней", api: "Discipline" },
  HABIT_MASTER: { name: "Мастер привычек", description: "Выполнения привычек", api: "HabitMaster" },
  IRON_WORD: { name: "Железное слово", description: "Дней подряд одной привычки", api: "IronWord" },
  TERMINATOR: { name: "Терминатор", description: "XP за этот месяц", api: "Terminator" },
  XP_HUNTER: { name: "XP-охотник", description: "Всего XP", api: "XpHunter" },
  UNSTOPPABLE: { name: "Напролом", description: "Уровень", api: "Unstoppable" },
  HEARTBEAT: { name: "Сердце бьётся", description: "Дней с активностью 90%+", api: "Heartbeat" },
  PIONEER: { name: "Первооткрыватель", description: "Выдаётся вручную", api: "Pioneer" },
  SOCIAL: { name: "Душа компании", description: "", api: "Social" },
}

export const DIFFICULTY_INFO: Record<TaskDifficulty, { label: string; xp: number; color: string }> = {
  TRIVIAL: { label: "Пустяк", xp: 5, color: "#9CA3AF" },
  EASY: { label: "Легко", xp: 10, color: "#34D399" },
  MEDIUM: { label: "Средне", xp: 25, color: "#FBBF24" },
  HARD: { label: "Сложно", xp: 50, color: "#F87171" },
}

export interface DayStat {
  date: string
  xp: number
  tasks: number
  habits: number
}

export interface SphereStat {
  id?: string | null
  name: string
  emoji?: string | null
  tasks: number
  habits: number
  xp: number
}

// GET /profile/insights
export interface ProfileInsights {
  currentStreak: number
  recordStreak: number
  activityDays: number
  activityWindow: number
  onTime: number
  withDeadline: number
  daily: DayStat[]
  spheres: SphereStat[]
  // Прогресс к бейджам по категориям (ключи в PascalCase, как на бэке).
  progress: Record<string, number>
}
