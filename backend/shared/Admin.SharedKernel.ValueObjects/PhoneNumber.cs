namespace Admin.SharedKernel.ValueObjects;

public sealed record PhoneNumber : IStringValueObject<PhoneNumber>
{
    public const int MaxLength = 20;

    private const string InvalidMessage =
        "Informe um telefone com 8 a 15 dígitos, usando apenas espaços, +, parênteses e hífen na formatação.";

    public string Value { get; }

    private PhoneNumber(string value)
    {
        Value = value;
    }

    public static ParseResult<PhoneNumber> Create(string? raw)
    {
        var trimmed = raw?.Trim() ?? string.Empty;

        if (!HasValidShape(trimmed))
        {
            return ParseResult<PhoneNumber>.Failure(InvalidMessage);
        }

        return ParseResult<PhoneNumber>.Success(new PhoneNumber(trimmed));
    }

    public static PhoneNumber Restore(string value)
    {
        return new PhoneNumber(value);
    }

    private static bool HasValidShape(string value)
    {
        if (value.Length is 0 or > MaxLength
            || value.LastIndexOf('+') > 0
            || !value.All(character => char.IsAsciiDigit(character) || character is ' ' or '+' or '(' or ')' or '-'))
        {
            return false;
        }

        return value.Count(char.IsAsciiDigit) is >= 8 and <= 15;
    }
}
