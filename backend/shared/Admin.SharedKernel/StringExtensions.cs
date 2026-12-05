using System.Globalization;

namespace Admin.SharedKernel;

public static class StringExtensions
{
    public static int? ToPositiveIntOrNull(this string? value)
    {
        return int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var number) && number > 0
            ? number
            : null;
    }
}
