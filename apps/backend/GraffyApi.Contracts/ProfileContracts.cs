namespace GraffyApi.Contracts;

public record ErrorResponse(string Error);

public record AvatarUploadResponse(string AvatarUrl);

public record UpdateProfileRequest(
    string? Nickname,
    string? AvatarUrl,
    string? Bio,
    string? City,
    string? GraphColor,
    string? Name = null,
    bool? DarkTheme = null
);

public record BadgeDto(
    Guid Id,
    string Code,
    string Title,
    string? Description,
    string? IconUrl,
    string Category,
    int Tier,
    int Requirement,
    bool ManualOnly,
    DateTime? IssuedAt
);

public record ProfileDto(
    Guid Id,
    string Email,
    string Nickname,
    string? AvatarUrl,
    string? Bio,
    string? City,
    string GraphColor,
    int Xp,
    string Role,
    List<BadgeDto> Badges
);

public record ProfileStatsDto(
    int TotalTasksCompleted,
    int TotalHabitsCompleted,
    int CurrentStreak,
    int TotalBadges
);

public record DayStatDto(string Date, int Xp, int Tasks, int Habits);

public record SphereStatDto(Guid? Id, string Name, string? Emoji, int Tasks, int Habits, int Xp);

// Статистика профиля: стрики, активность, пунктуальность, графики и прогресс к бейджам.
public record ProfileInsightsDto(
    int CurrentStreak,
    int RecordStreak,
    int ActivityDays,
    int ActivityWindow,
    int OnTime,
    int WithDeadline,
    List<DayStatDto> Daily,
    List<SphereStatDto> Spheres,
    Dictionary<string, int> Progress
);

public record PublicProfileDto(
    Guid Id,
    string Nickname,
    string? AvatarUrl,
    string? Bio,
    string? City,
    int Xp,
    string GraphColor,
    List<BadgeDto> Badges
);
