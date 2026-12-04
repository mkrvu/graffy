using Microsoft.EntityFrameworkCore;

namespace GraffyApi.Data;

// Схема создаётся через EnsureCreated, а он ничего не делает с уже существующей базой.
// Поэтому новые колонки и таблицы добавляем идемпотентным SQL при старте:
// на свежей базе EnsureCreated уже всё создал и команды ничего не меняют,
// на проде — дотягивают схему до текущей модели. Добавлять новые команды только в конец.
public static class SchemaUpgrader
{
    private static readonly string[] Statements =
    {
        // v2: профиль, гости, активность, рефералы
        """ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "Name" character varying(40) NULL""",
        """ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "CoverUrl" character varying(512) NULL""",
        """ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "DarkTheme" boolean NOT NULL DEFAULT FALSE""",
        """ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "IsGuest" boolean NOT NULL DEFAULT FALSE""",
        """ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "LastActiveAt" timestamp with time zone NULL""",
        """ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "ReferralCode" character varying(16) NULL""",
        """CREATE UNIQUE INDEX IF NOT EXISTS "IX_Users_ReferralCode" ON "Users" ("ReferralCode")""",
        """
        CREATE TABLE IF NOT EXISTS "UserActivityDays" (
            "UserId" uuid NOT NULL,
            "Day" date NOT NULL,
            CONSTRAINT "PK_UserActivityDays" PRIMARY KEY ("UserId", "Day"),
            CONSTRAINT "FK_UserActivityDays_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
        )
        """,
        // v3: дневные лимиты XP
        """ALTER TABLE "Tasks" ADD COLUMN IF NOT EXISTS "AwardedXp" integer NULL""",
    };

    public static async Task UpgradeAsync(AppDbContext db)
    {
        foreach (var sql in Statements)
            await db.Database.ExecuteSqlRawAsync(sql);
    }
}
