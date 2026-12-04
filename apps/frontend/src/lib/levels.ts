// Уровни — та же формула, что на бэке (LevelCalculator): уровень 1 = 100 XP, до 2-го ещё 50,
// дальше каждый уровень требует на LEVEL_STEP («ключевая ставка XP») больше предыдущего.
// Обычно уровень приходит с бэка; здесь — для экранов, где есть только XP (админка).
export const LEVEL_STEP = 195

export function levelThreshold(level: number): number {
  if (level <= 0) return 0
  if (level === 1) return 100
  let total = 100
  let delta = 50
  for (let l = 2; l <= level; l++) {
    total += delta
    delta += LEVEL_STEP
  }
  return total
}

export function getLevelFromXP(xp: number): number {
  let level = 0
  while (xp >= levelThreshold(level + 1) && level < 10000) level++
  return level
}

export function getLevelProgress(xp: number) {
  const currentLevel = getLevelFromXP(xp)
  const currentLevelXP = levelThreshold(currentLevel)
  const nextLevelXP = levelThreshold(currentLevel + 1)
  const xpNeeded = nextLevelXP - currentLevelXP
  const progressPercent = Math.min(100, Math.floor(((xp - currentLevelXP) / xpNeeded) * 100))
  return { currentLevel, currentLevelXP, xpNeeded, nextLevelXP, progressPercent }
}
