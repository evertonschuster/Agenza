namespace ServicesService.Domain.ValueObjects;

// "Orientações ao paciente": what to do before the procedure (before) and after it (after), in plain text.
public sealed record PatientGuidance : IObjectValueObject<PatientGuidance>
{
    public const int MaxLength = 1000;

    public const string BeforeTooLong = "As orientações antes do procedimento devem ter no máximo 1000 caracteres.";
    public const string AfterTooLong = "As orientações depois do procedimento devem ter no máximo 1000 caracteres.";

    public static PatientGuidance None { get; } = new(null, null);

    public string? Before { get; }
    public string? After { get; }

    private PatientGuidance(string? before, string? after)
    {
        Before = before;
        After = after;
    }

    public static ParseResult<PatientGuidance> Create(string? before = null, string? after = null)
    {
        var trimmedBefore = Normalize(before);
        var trimmedAfter = Normalize(after);

        if (trimmedBefore?.Length > MaxLength)
        {
            return ParseResult<PatientGuidance>.Failure(BeforeTooLong);
        }

        if (trimmedAfter?.Length > MaxLength)
        {
            return ParseResult<PatientGuidance>.Failure(AfterTooLong);
        }

        return ParseResult<PatientGuidance>.Success(new PatientGuidance(trimmedBefore, trimmedAfter));
    }

    private static string? Normalize(string? text)
    {
        var trimmed = text?.Trim();

        return string.IsNullOrEmpty(trimmed) ? null : trimmed;
    }
}
