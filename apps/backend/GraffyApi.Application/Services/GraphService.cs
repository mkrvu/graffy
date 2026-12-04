using GraffyApi.Contracts;
using GraffyApi.Data;
using GraffyApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

public interface IGraphService
{
    Task<PersonalGraphDto?> GetPersonalAsync(Guid userId);
    Task<ServiceResultGraph<PersonalGraphDto>> GetUserForViewerAsync(Guid viewerId, Guid userId);
    Task<ClanGraphDto?> GetClanAsync(Guid userId);
    Task<GlobalMapDto> GetGlobalAsync(Guid viewerId);
}

public record ServiceResultGraph<T>(T? Data, bool Forbidden);

public class GraphService : IGraphService
{
    private readonly AppDbContext _db;

    public GraphService(AppDbContext db) => _db = db;

    private static string D(DateTime d) => d.ToString("yyyy-MM-dd");

    public async Task<PersonalGraphDto?> GetPersonalAsync(Guid userId)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return null;
        var clan = await _db.ClanMembers.AsNoTracking().Where(m => m.UserId == userId)
            .Select(m => new { m.Clan.Id, m.Clan.Name, m.Clan.Color }).FirstOrDefaultAsync();
        return await BuildAsync(user, clan?.Id, clan?.Name, clan?.Color);
    }

    // Чужой граф видно участникам одного клана.
    public async Task<ServiceResultGraph<PersonalGraphDto>> GetUserForViewerAsync(Guid viewerId, Guid userId)
    {
        if (viewerId != userId)
        {
            var viewerClan = await _db.ClanMembers.Where(m => m.UserId == viewerId).Select(m => (Guid?)m.ClanId).FirstOrDefaultAsync();
            var targetClan = await _db.ClanMembers.Where(m => m.UserId == userId).Select(m => (Guid?)m.ClanId).FirstOrDefaultAsync();
            if (viewerClan == null || viewerClan != targetClan) return new(null, true);
        }
        return new(await GetPersonalAsync(userId), false);
    }

    public async Task<ClanGraphDto?> GetClanAsync(Guid userId)
    {
        var membership = await _db.ClanMembers.AsNoTracking().Include(m => m.Clan).FirstOrDefaultAsync(m => m.UserId == userId);
        if (membership == null) return null;
        var clan = membership.Clan;
        var users = await _db.ClanMembers.AsNoTracking().Where(m => m.ClanId == clan.Id)
            .OrderBy(m => m.JoinedAt).Select(m => m.User).ToListAsync();
        var members = new List<PersonalGraphDto>();
        foreach (var u in users) members.Add(await BuildAsync(u, clan.Id, clan.Name, clan.Color));
        return new ClanGraphDto(clan.Id, clan.Name, clan.Color, members);
    }

    private async Task<PersonalGraphDto> BuildAsync(User user, Guid? clanId, string? clanName, string? clanColor)
    {
        var tasks = await _db.Tasks.AsNoTracking()
            .Where(t => t.UserId == user.Id && t.IsCompleted && t.CompletedAt != null)
            .Select(t => new { t.Id, t.Title, t.Difficulty, At = t.CompletedAt!.Value, XpReward = t.AwardedXp ?? t.XpReward })
            .ToListAsync();
        var habits = await _db.HabitCompletions.AsNoTracking()
            .Where(c => c.UserId == user.Id)
            .Select(c => new { c.Id, c.HabitId, c.Habit.Title, c.Habit.Difficulty, At = c.CompletedAt, c.XpReward })
            .ToListAsync();

        var items = tasks.Select(t => new GraphItemDto(t.Id.ToString(), t.Id.ToString(), "t", t.Title, (int)t.Difficulty, D(t.At), t.XpReward))
            .Concat(habits.Select(h => new GraphItemDto(h.Id.ToString(), h.HabitId.ToString(), "h", h.Title, (int)h.Difficulty, D(h.At), h.XpReward)))
            .OrderBy(i => i.Date)
            .ToList();

        var today = DateTime.UtcNow.Date;
        var (rec, cur) = Streaks(items.Select(i => i.Date), today);
        var created = user.CreatedAt.Date;
        // Граф растёт с регистрации, но если история старше (демо, перенос) — с первой записи.
        if (items.Count > 0 && DateTime.Parse(items[0].Date) < created) created = DateTime.Parse(items[0].Date);
        var growth = Math.Max(1, (today - created).Days + 1);

        var stats = new GraphStatsDto(user.Xp, tasks.Count, habits.Count, growth, rec, cur);
        var color = clanColor ?? GraphPalette.Normalize(user.GraphColor);
        return new PersonalGraphDto(
            new GraphUserDto(user.Id, user.Nickname, user.AvatarUrl, color, created, clanId, clanName),
            items, stats, D(today));
    }

    // Рекорд и текущий стрик: дни подряд хотя бы с одним выполнением. Текущий заканчивается сегодня или вчера.
    public static (int Record, int Current) Streaks(IEnumerable<string> dates, DateTime today)
    {
        var days = dates.Distinct().Select(DateTime.Parse).OrderBy(d => d).ToList();
        int rec = 0, run = 0;
        DateTime? prev = null;
        foreach (var d in days)
        {
            run = prev != null && prev.Value.AddDays(1) == d ? run + 1 : 1;
            rec = Math.Max(rec, run);
            prev = d;
        }
        var set = days.ToHashSet();
        var c = set.Contains(today) ? today : today.AddDays(-1);
        var cur = 0;
        while (set.Contains(c)) { cur++; c = c.AddDays(-1); }
        return (rec, cur);
    }

    public async Task<GlobalMapDto> GetGlobalAsync(Guid viewerId)
    {
        var today = DateTime.UtcNow.Date;
        var users = await _db.Users.AsNoTracking()
            .Where(u => !u.IsGuest || u.Id == viewerId)
            .Select(u => new { u.Id, u.Nickname, u.AvatarUrl, u.GraphColor, u.ReferredByUserId, u.Xp, u.CreatedAt })
            .ToListAsync();
        var clans = await _db.ClanMembers.AsNoTracking()
            .Select(m => new { m.UserId, m.ClanId, m.Clan.Name, m.Clan.Color })
            .ToDictionaryAsync(m => m.UserId);

        var lastTask = await _db.Tasks.AsNoTracking().Where(t => t.IsCompleted && t.CompletedAt != null)
            .GroupBy(t => t.UserId).Select(g => new { g.Key, Last = g.Max(t => t.CompletedAt!.Value), N = g.Count() })
            .ToDictionaryAsync(x => x.Key);
        var lastHabit = await _db.HabitCompletions.AsNoTracking()
            .GroupBy(c => c.UserId).Select(g => new { g.Key, Last = g.Max(c => c.CompletedAt), N = g.Count() })
            .ToDictionaryAsync(x => x.Key);

        var list = new List<GlobalUserDto>();
        long totalXp = 0;
        int totalTasks = 0, totalHabits = 0;
        var firstDay = today;
        foreach (var u in users)
        {
            clans.TryGetValue(u.Id, out var clan);
            lastTask.TryGetValue(u.Id, out var lt);
            lastHabit.TryGetValue(u.Id, out var lh);
            var last = new[] { lt?.Last, lh?.Last }.Where(x => x != null).Select(x => x!.Value.Date).DefaultIfEmpty(u.CreatedAt.Date).Max();
            var created = u.CreatedAt.Date;
            if (created < firstDay && u.Id != viewerId) firstDay = created;
            list.Add(new GlobalUserDto(
                u.Id, u.Nickname, u.AvatarUrl, clan?.Color ?? GraphPalette.Normalize(u.GraphColor), clan?.ClanId, clan?.Name, u.ReferredByUserId,
                u.Xp, LevelCalculator.GetLevel(u.Xp), Math.Max(1, (today - created).Days + 1), Math.Max(0, (today - last).Days)));
            totalXp += u.Xp;
            totalTasks += lt?.N ?? 0;
            totalHabits += lh?.N ?? 0;
        }

        var stats = new GlobalStatsDto(totalXp, totalTasks, totalHabits, Math.Max(1, (today - firstDay).Days + 1));
        return new GlobalMapDto(list, stats, D(today));
    }
}
