namespace Admin.SharedKernel.ValueObjects;

public sealed record PhoneNumber : IStringValueObject<PhoneNumber>
{
    public const int MaxLength = 20;

    private const string InvalidMessage =
        "Informe um telefone brasileiro com DDD, como (11) 91234-5678 ou +55 (11) 91234-5678.";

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

        var digits = new string(value.Where(char.IsAsciiDigit).ToArray());
        var nationalNumber = digits.AsSpan();
        if (nationalNumber.Length is 12 or 13 && nationalNumber.StartsWith("55", StringComparison.Ordinal))
        {
            nationalNumber = nationalNumber[2..];
        }
        else if (value[0] == '+')
        {
            return false;
        }

        if (nationalNumber.Length is not (10 or 11))
        {
            return false;
        }

        var areaCode = (nationalNumber[0] - '0') * 10 + nationalNumber[1] - '0';
        return areaCode is >= 11 and <= 19
            or 21 or 22 or 24 or 27 or 28
            or >= 31 and <= 35 or 37 or 38
            or >= 41 and <= 49
            or 51 or 53 or 54 or 55
            or >= 61 and <= 69
            or 71 or 73 or 74 or 75 or 77 or 79
            or >= 81 and <= 89
            or >= 91 and <= 99;
    }
}
