using GraffyApi.Data;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

// Все метрики пользователя для бейджей и статистики профиля, одним проходом по его данным.
public record UserMetricsResult(
    int TasksDone,
    int HabitDays,
    int CurrentStreak,
    int RecordStreak,
    int ActivityDays90,
    int OnTime,
    int WithDeadline,
    int IronWord,
    int HeartbeatDays,
    int MonthlyXp,
    int Level);

public static class UserMetrics
{
    public const int ActivityWindow = 90;

    public static async Task<UserMetricsResult> ComputeAsync(AppDbContext db, Guid userId, DateTime now)
    {
        var today = now.Date;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var tasks = await db.Tasks.AsNoTracking()
            .Where(t => t.UserId == userId && (t.IsCompleted || t.DueDate != null))
            .Select(t => new { t.IsCompleted, t.CompletedAt, t.DueDate, Xp = t.AwardedXp ?? t.XpReward })
            .ToListAsync();
        var habits = await db.HabitCompletions.AsNoTracking()
            .Where(c => c.UserId == userId)
            .Select(c => new { c.HabitId, c.CompletedAt, c.XpReward })
            .ToListAsync();
        var activity = await db.UserActivityDays.AsNoTracking()
            .Where(a => a.UserId == userId)
            .Select(a => a.Day)
            .ToListAsync();
        var xp = await db.Users.Where(u => u.Id == userId).Select(u => u.Xp).FirstOrDefaultAsync();

        var done = tasks.Where(t => t.IsCompleted && t.CompletedAt != null).ToList();

        // Стрики — по дням с хотя бы одним выполнением.
        var days = done.Select(t => t.CompletedAt!.Value.ToString("yyyy-MM-dd"))
            .Concat(habits.Select(h => h.CompletedAt.ToString("yyyy-MM-dd")));
        var (record, current) = GraphService.Streaks(days, today);

        // Активность: дни входа за последние 90 дней.
        var act = activity.ToHashSet();
        var todayD = DateOnly.FromDateTime(today);
        var activity90 = act.Count(d => d > todayD.AddDays(-ActivityWindow) && d <= todayD);

        // Пунктуальность: выполнено в срок / задачи с дедлайном, срок которых наступил или которые выполнены.
        var withDeadline = tasks.Where(t => t.DueDate != null && (t.IsCompleted || t.DueDate.Value.Date < today)).ToList();
        var onTime = withDeadline.Count(t => t.IsCompleted && t.CompletedAt != null && t.CompletedAt.Value.Date <= t.DueDate!.Value.Date);

        // «Железное слово»: самая длинная серия дней подряд по одной привычке.
        var iron = 0;
        foreach (var g in habits.GroupBy(h => h.HabitId))
        {
            var ds = g.Select(h => h.CompletedAt.ToString("yyyy-MM-dd"));
            var (r, _) = GraphService.Streaks(ds, today);
            iron = Math.Max(iron, r);
        }

        // «Сердце бьётся»: самая длинная серия дней, в каждый из которых активность за 90 дней была ≥ 90%.
        var heartbeat = 0;
        if (act.Count >= 81)
        {
            var first = act.Min();
            var run = 0;
            var window = 0;
            for (var d = first; d <= todayD; d = d.AddDays(1))
            {
                if (act.Contains(d)) window++;
                if (act.Contains(d.AddDays(-ActivityWindow))) window--;
                if (window * 10 >= ActivityWindow * 9) { run++; heartbeat = Math.Max(heartbeat, run); }
                else run = 0;
            }
        }

        var monthlyXp = done.Where(t => t.CompletedAt >= monthStart).Sum(t => t.Xp)
            + habits.Where(h => h.CompletedAt >= monthStart).Sum(h => h.XpReward);

        return new UserMetricsResult(done.Count, habits.Count, current, record, activity90, onTime, withDeadline.Count,
            iron, heartbeat, monthlyXp, LevelCalculator.GetLevel(xp));
    }
}
