namespace ServicesService.Domain.ValueObjects;

// Fixed 8-color palette shared with the frontend - not a free-form hex value.
// Palette membership is also checked in CreateTagCommandValidator/UpdateTagCommandValidator
// (cheap, data-only shape rule) - this is defense-in-depth for a genuine domain invariant.
public sealed record TagColor : IStringValueObject<TagColor>
{
    public const int Length = 7;

    public static readonly IReadOnlyList<string> Palette =
    [
        "#0d9488", // teal
        "#0ea5e9", // sky
        "#8b5cf6", // violet
        "#ec4899", // pink
        "#ef4444", // red
        "#f59e0b", // amber
        "#22c55e", // green
        "#64748b", // slate
    ];

    private static readonly string NotInPalette =
        $"A cor da etiqueta deve ser um dos valores da paleta: {string.Join(", ", Palette)}.";

    public string Value { get; }

    private TagColor(string value)
    {
        Value = value;
    }

    public static ParseResult<TagColor> Create(string? raw)
    {
        var normalized = raw?.Trim().ToLowerInvariant() ?? string.Empty;

        return Palette.Contains(normalized)
            ? ParseResult<TagColor>.Success(new TagColor(normalized))
            : ParseResult<TagColor>.Failure(NotInPalette);
    }

    public static TagColor Restore(string value)
    {
        return new TagColor(value);
    }
}
