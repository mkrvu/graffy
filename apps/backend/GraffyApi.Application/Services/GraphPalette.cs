namespace GraffyApi.Services;

// 20 цветов графа на выбор пользователя. Если пользователь в клане, граф красится цветом клана.
public static class GraphPalette
{
    public const string Default = "#9957FF";

    public static readonly string[] Colors =
    {
        "#9957FF", "#7C3AED", "#5B5BF7", "#3D7BFF", "#2FA8F5",
        "#47C3E9", "#18C5B6", "#18A999", "#2BB673", "#7BC043",
        "#C2C21C", "#FBCD63", "#FFA41B", "#FF7A45", "#F33B55",
        "#E0407F", "#FFA1FC", "#C05CE6", "#8D6E63", "#2B2B33",
    };

    // Старые цвета кланов из первой версии — продолжают приниматься.
    private static readonly string[] LegacyClanColors = { "#F23B54", "#48D5E8" };

    public static bool IsAllowed(string? color) =>
        color != null && (Colors.Contains(color, StringComparer.OrdinalIgnoreCase)
                          || LegacyClanColors.Contains(color, StringComparer.OrdinalIgnoreCase));

    public static string Normalize(string? color) =>
        Colors.FirstOrDefault(c => string.Equals(c, color, StringComparison.OrdinalIgnoreCase)) ?? Default;
}
