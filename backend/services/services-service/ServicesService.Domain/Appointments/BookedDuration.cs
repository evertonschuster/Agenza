namespace ServicesService.Domain.Appointments;

// The service's duration as it was when the appointment was booked; a later edit of the service does not reach it.
public sealed record BookedDuration : IObjectValueObject<BookedDuration>
{
    public const string AllRequired = "Informe a duração mínima, a padrão e a máxima do atendimento.";
    public const string Invalid = "A duração do atendimento deve ter mínima, padrão e máxima positivas, nessa ordem.";

    public int MinMinutes { get; }
    public int DefaultMinutes { get; }
    public int MaxMinutes { get; }

    private BookedDuration(int minMinutes, int defaultMinutes, int maxMinutes)
    {
        MinMinutes = minMinutes;
        DefaultMinutes = defaultMinutes;
        MaxMinutes = maxMinutes;
    }

    public static ParseResult<BookedDuration> Create(int? minMinutes, int? defaultMinutes, int? maxMinutes)
    {
        if (minMinutes is not { } min || defaultMinutes is not { } standard || maxMinutes is not { } max)
        {
            return ParseResult<BookedDuration>.Failure(AllRequired);
        }

        if (min < 1 || min > standard || standard > max)
        {
            return ParseResult<BookedDuration>.Failure(Invalid);
        }

        return ParseResult<BookedDuration>.Success(new BookedDuration(min, standard, max));
    }
}
