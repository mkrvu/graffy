using GraffyApi.Data;
using GraffyApi.Domain;
using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Services;

// Начальное наполнение аккаунта: 5 сфер у каждого нового пользователя,
// а у гостя — ещё и демо-история, чтобы граф и статистика были не пустыми.
public static class UserBootstrap
{
    public static readonly (string Name, string Emoji)[] DefaultSpheres =
    {
        ("Спорт", "1f3c3"), ("Учёба", "1f4da"), ("Работа", "1f4bc"), ("Отношения", "2764"), ("Хобби", "1f3a8"),
    };

    public static List<Sphere> AddDefaultSpheres(AppDbContext db, Guid userId)
    {
        var now = DateTime.UtcNow;
        var list = DefaultSpheres
            .Select((s, i) => new Sphere { Id = Guid.NewGuid(), UserId = userId, Name = s.Name, Emoji = s.Emoji, CreatedAt = now.AddMilliseconds(i) })
            .ToList();
        db.Spheres.AddRange(list);
        return list;
    }

    public static string NewReferralCode()
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        return string.Create(8, 0, (span, _) =>
        {
            for (var i = 0; i < span.Length; i++) span[i] = alphabet[Random.Shared.Next(alphabet.Length)];
        });
    }

    public static async Task<string> UniqueReferralCodeAsync(AppDbContext db)
    {
        while (true)
        {
            var code = NewReferralCode();
            if (!await db.Users.AnyAsync(u => u.ReferralCode == code)) return code;
        }
    }

    public static async Task<string> UniqueNicknameAsync(AppDbContext db)
    {
        while (true)
        {
            var nick = NicknameGenerator.Generate();
            if (!await db.Users.AnyAsync(u => u.Nickname == nick)) return nick;
        }
    }

    // Демо-данные гостя: ~75 дней истории задач и привычек + несколько открытых задач.
    public static void AddGuestDemo(AppDbContext db, User user, List<Sphere> spheres)
    {
        var rng = new Random();
        var today = DateTime.UtcNow.Date;
        var names = new[]
        {
            "Выбросить мусор", "Пробежка в парке", "Прочитать главу книги", "Сдать отчёт", "Позвонить маме",
            "Приготовить ужин", "Разобрать почту", "Сходить в зал", "Купить продукты", "Подготовить презентацию",
            "Повторить конспект", "Полить цветы",
        };
        var xp = 0;
        var k = 0;
        for (var day = 75; day >= 1; day--)
        {
            if (rng.NextDouble() < 0.38) continue;
            var n = 1 + rng.Next(3);
            for (var j = 0; j < n; j++)
            {
                var d = (Difficulty)rng.Next(4);
                var reward = XpCalculator.GetXpReward(d);
                var done = today.AddDays(-day).AddHours(9 + rng.Next(12));
                db.Tasks.Add(new TaskItem
                {
                    Id = Guid.NewGuid(), UserId = user.Id, Title = names[k++ % names.Length], Difficulty = d,
                    XpReward = reward, IsCompleted = true, CompletedAt = DateTime.SpecifyKind(done, DateTimeKind.Utc),
                    DueDate = DateTime.SpecifyKind(today.AddDays(-day + rng.Next(2)), DateTimeKind.Utc),
                    SphereId = spheres[k % spheres.Count].Id,
                    CreatedAt = DateTime.SpecifyKind(done.AddDays(-2), DateTimeKind.Utc),
                });
                xp += reward;
            }
        }

        var open = new (string Title, Difficulty D, int Offset)[]
        {
            ("Выбросить мусор", Difficulty.Trivial, 1), ("Подготовить презентацию", Difficulty.Hard, 2),
            ("Сходить в зал", Difficulty.Medium, 0), ("Прочитать главу книги", Difficulty.Easy, 5),
            ("Купить продукты", Difficulty.Trivial, -1),
        };
        foreach (var (title, d, offset) in open)
        {
            db.Tasks.Add(new TaskItem
            {
                Id = Guid.NewGuid(), UserId = user.Id, Title = title, Difficulty = d, XpReward = XpCalculator.GetXpReward(d),
                DueDate = DateTime.SpecifyKind(today.AddDays(offset), DateTimeKind.Utc),
                SphereId = spheres[(int)d % spheres.Count].Id, CreatedAt = DateTime.UtcNow,
            });
        }

        Habit H(string emoji, string title, int sphere, Difficulty d, int amount, string unit, int startAgo) => new()
        {
            Id = Guid.NewGuid(), UserId = user.Id, SphereId = spheres[sphere].Id, Title = title, Difficulty = d,
            XpReward = XpCalculator.GetXpReward(d), Emoji = emoji, Frequency = HabitFrequency.Daily,
            GoalAmount = amount, GoalUnit = unit,
            StartDate = DateTime.SpecifyKind(today.AddDays(-startAgo), DateTimeKind.Utc), CreatedAt = DateTime.UtcNow,
        };
        var habits = new[]
        {
            H("1f3c3", "Пробежка", 0, Difficulty.Easy, 1, "км", 60),
            H("1f4da", "Чтение", 1, Difficulty.Trivial, 20, "страниц", 60),
            H("1f4a7", "Вода", 4, Difficulty.Trivial, 2, "литра", 30),
        };
        db.Habits.AddRange(habits);
        foreach (var h in habits)
        {
            for (var day = 60; day >= 1; day--)
            {
                var date = today.AddDays(-day);
                if (date < h.StartDate!.Value.Date || rng.NextDouble() > 0.55) continue;
                db.HabitCompletions.Add(new HabitCompletion
                {
                    Id = Guid.NewGuid(), HabitId = h.Id, UserId = user.Id,
                    CompletedAt = DateTime.SpecifyKind(date.AddHours(8), DateTimeKind.Utc), XpReward = h.XpReward,
                });
                xp += h.XpReward;
            }
        }

        for (var day = 75; day >= 0; day--)
            if (rng.NextDouble() < 0.7 || day == 0)
                db.UserActivityDays.Add(new UserActivityDay { UserId = user.Id, Day = DateOnly.FromDateTime(today.AddDays(-day)) });

        user.Xp += xp;
    }
}
