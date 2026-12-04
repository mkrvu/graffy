namespace GraffyApi.Services;

// Случайный ник при регистрации: 6–9 латинских букв, не больше 3 согласных подряд,
// минимум 2 гласные (при 9 символах — 3). Потом пользователь может его сменить.
public static class NicknameGenerator
{
    private const string Vowels = "aeiouy";
    private const string Consonants = "bcdfghjklmnprstvz";

    public static string Generate(Random? rng = null)
    {
        rng ??= Random.Shared;
        while (true)
        {
            var len = rng.Next(6, 10);
            var chars = new char[len];
            var run = 0;
            for (var i = 0; i < len; i++)
            {
                // Чередуем с перевесом в сторону согласных, но не больше 3 подряд.
                var vowel = run >= 3 || rng.NextDouble() < 0.42;
                if (vowel)
                {
                    chars[i] = Vowels[rng.Next(Vowels.Length)];
                    run = 0;
                }
                else
                {
                    chars[i] = Consonants[rng.Next(Consonants.Length)];
                    run++;
                }
            }
            var s = new string(chars);
            if (IsValid(s)) return s;
        }
    }

    public static bool IsValid(string s)
    {
        if (s.Length < 6 || s.Length > 9) return false;
        var vowels = 0;
        var run = 0;
        foreach (var c in s)
        {
            if (Vowels.Contains(c)) { vowels++; run = 0; }
            else if (Consonants.Contains(c)) { run++; if (run > 3) return false; }
            else return false;
        }
        return vowels >= (s.Length == 9 ? 3 : 2);
    }
}
