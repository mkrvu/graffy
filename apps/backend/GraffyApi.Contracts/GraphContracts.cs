namespace GraffyApi.Contracts;

// Граф строится на клиенте: сервер отдаёт историю выполненного, клиент собирает
// пользователь → месяц → день → задачи/привычки, белые дни и силовую раскладку.

public record GraphUserDto(
    Guid Id,
    string Nickname,
    string? AvatarUrl,
    // Цвет графа: цвет клана, если пользователь в клане, иначе свой.
    string Color,
    DateTime CreatedAt,
    Guid? ClanId,
    string? ClanName
);

// Kind: "t" — задача, "h" — привычка. RefId — id задачи или привычки (для перехода к карточке). Date — yyyy-MM-dd (UTC).
public record GraphItemDto(string Id, string RefId, string Kind, string Title, int Difficulty, string Date, int Xp);

public record GraphStatsDto(int Xp, int Tasks, int Habits, int GrowthDays, int RecordStreak, int CurrentStreak);

public record PersonalGraphDto(GraphUserDto User, List<GraphItemDto> Items, GraphStatsDto Stats, string Today);

public record ClanGraphDto(Guid ClanId, string Name, string Color, List<PersonalGraphDto> Members);

public record GlobalUserDto(
    Guid Id,
    string Nickname,
    string? AvatarUrl,
    string Color,
    Guid? ClanId,
    string? ClanName,
    Guid? ReferredBy,
    int Xp,
    int Level,
    int GrowthDays,
    // Дней без выполненных задач и привычек: от 30 — «космический мусор» на краю карты.
    int InactiveDays
);

public record GlobalStatsDto(long Xp, int Tasks, int Habits, int GrowthDays);

public record GlobalMapDto(List<GlobalUserDto> Users, GlobalStatsDto Stats, string Today);
