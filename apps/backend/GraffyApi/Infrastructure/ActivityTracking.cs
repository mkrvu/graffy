using System.Collections.Concurrent;
using System.Security.Claims;
using GraffyApi.Data;
using GraffyApi.Services;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Infrastructure;

// Отмечает день входа пользователя (раз в сутки на пользователя) — для «Активности»
// и неактивности графа, и обновляет LastActiveAt.
public class ActivityTrackingMiddleware
{
    private static readonly ConcurrentDictionary<Guid, DateOnly> Seen = new();
    private readonly RequestDelegate _next;

    public ActivityTrackingMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext ctx, AppDbContext db, ILogger<ActivityTrackingMiddleware> log)
    {
        var id = ctx.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id != null && Guid.TryParse(id, out var userId))
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (!Seen.TryGetValue(userId, out var last) || last != today)
            {
                try
                {
                    await db.Database.ExecuteSqlInterpolatedAsync(
                        $"""INSERT INTO "UserActivityDays" ("UserId", "Day") SELECT {userId}, {today} WHERE EXISTS (SELECT 1 FROM "Users" WHERE "Id" = {userId}) ON CONFLICT DO NOTHING""");
                    await db.Users.Where(u => u.Id == userId)
                        .ExecuteUpdateAsync(s => s.SetProperty(u => u.LastActiveAt, DateTime.UtcNow));
                    Seen[userId] = today;
                }
                catch (Exception e)
                {
                    log.LogWarning(e, "Activity tracking failed");
                }
            }
        }
        await _next(ctx);
    }
}

// Раз в час удаляет гостей, которые не заходили больше суток.
public class GuestCleanupService : BackgroundService
{
    private readonly IServiceProvider _sp;
    private readonly ILogger<GuestCleanupService> _log;

    public GuestCleanupService(IServiceProvider sp, ILogger<GuestCleanupService> log)
    {
        _sp = sp;
        _log = log;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _sp.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var n = await GuestCleanup.DeleteStaleAsync(db);
                if (n > 0) _log.LogInformation("Deleted {Count} stale guest accounts", n);
            }
            catch (Exception e)
            {
                _log.LogWarning(e, "Guest cleanup failed");
            }
            try { await Task.Delay(TimeSpan.FromHours(1), stoppingToken); } catch (TaskCanceledException) { }
        }
    }
}
