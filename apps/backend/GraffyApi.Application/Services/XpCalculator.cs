using GraffyApi.Data;
using GraffyApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

public static class XpCalculator
{
    public static int GetXpReward(Difficulty difficulty) => difficulty switch
    {
        Difficulty.Trivial => 5,
        Difficulty.Easy    => 10,
        Difficulty.Medium  => 25,
        Difficulty.Hard    => 50,
        _ => 0
    };

    // Дневные лимиты: сверх лимита выполнение засчитывается, но даёт 0 XP. У «средних» лимита нет.
    public static int? DailyLimit(Difficulty difficulty) => difficulty switch
    {
        Difficulty.Trivial => 10,
        Difficulty.Easy    => 5,
        Difficulty.Hard    => 3,
        _ => null
    };

    // Сколько XP начислить за выполнение сейчас с учётом уже начисленного сегодня (по UTC).
    public static async Task<int> AwardForTodayAsync(AppDbContext db, Guid userId, Difficulty difficulty, int reward, DateTime now)
    {
        var limit = DailyLimit(difficulty);
        if (limit == null || reward <= 0) return reward;
        var from = now.Date;
        var to = from.AddDays(1);
        var tasks = await db.Tasks.CountAsync(t => t.UserId == userId && t.IsCompleted && t.Difficulty == difficulty
            && t.CompletedAt >= from && t.CompletedAt < to && (t.AwardedXp ?? t.XpReward) > 0);
        var habits = await db.HabitCompletions.CountAsync(c => c.UserId == userId && c.Habit.Difficulty == difficulty
            && c.CompletedAt >= from && c.CompletedAt < to && c.XpReward > 0);
        return tasks + habits >= limit ? 0 : reward;
    }

    public static bool TryParseDifficulty(string value, out Difficulty result) =>
        Enum.TryParse(value, ignoreCase: true, out result);
}
