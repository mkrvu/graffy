namespace GraffyApi.Services;

// Уровни по таблице команды: уровень 1 — 100 XP, до уровня 2 нужно ещё 50,
// а каждый следующий уровень требует на Step («ключевая ставка XP», по умолчанию 195) больше предыдущего:
// Δ(2) = 50, Δ(L) = Δ(L−1) + Step. Получается 0, 100, 150, 395, 835, 1470 … 34395 (20 ур.) и дальше без потолка.
public static class LevelCalculator
{
    // Задаётся при старте из конфигурации XP_LEVEL_STEP.
    public static int Step { get; set; } = 195;

    // Суммарный XP, нужный для уровня.
    public static long Threshold(int level)
    {
        if (level <= 0) return 0;
        if (level == 1) return 100;
        long total = 100, delta = 50;
        for (var l = 2; l <= level; l++)
        {
            total += delta;
            delta += Step;
        }
        return total;
    }

    public static int GetLevel(int xp)
    {
        var level = 0;
        while (xp >= Threshold(level + 1) && level < 10_000) level++;
        return level;
    }

    // Уровень, XP внутри уровня, сколько XP в этом уровне всего, процент прогресса (0..100).
    public static (int Level, int XpInLevel, int XpForLevel, int ProgressPercent) GetProgress(int xp)
    {
        xp = Math.Max(0, xp);
        var level = GetLevel(xp);
        var current = Threshold(level);
        var span = (int)(Threshold(level + 1) - current);
        var inLevel = (int)(xp - current);
        var percent = span <= 0 ? 0 : (int)Math.Floor(Math.Min(100.0, inLevel * 100.0 / span));
        return (level, inLevel, span, percent);
    }
}
