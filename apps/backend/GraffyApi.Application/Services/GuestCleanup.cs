using GraffyApi.Data;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

// Удаление гостевых аккаунтов вместе с данными. Порядок явный: у привычек FK на сферы с RESTRICT.
public static class GuestCleanup
{
    public static async Task DeleteUsersAsync(AppDbContext db, IReadOnlyCollection<Guid> ids)
    {
        if (ids.Count == 0) return;
        await db.HabitCompletions.Where(c => ids.Contains(c.UserId)).ExecuteDeleteAsync();
        await db.Habits.Where(h => ids.Contains(h.UserId)).ExecuteDeleteAsync();
        await db.Tasks.Where(t => ids.Contains(t.UserId)).ExecuteDeleteAsync();
        await db.Spheres.Where(s => ids.Contains(s.UserId)).ExecuteDeleteAsync();
        await db.Users.Where(u => ids.Contains(u.Id) && u.IsGuest).ExecuteDeleteAsync();
    }

    // Гости, которые не заходили больше суток.
    public static async Task<int> DeleteStaleAsync(AppDbContext db)
    {
        var border = DateTime.UtcNow.AddDays(-1);
        var ids = await db.Users
            .Where(u => u.IsGuest && (u.LastActiveAt == null || u.LastActiveAt < border))
            .Select(u => u.Id)
            .ToListAsync();
        await DeleteUsersAsync(db, ids);
        return ids.Count;
    }
}
