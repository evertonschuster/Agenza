namespace ServicesService.Domain.ValueObjects;

// "Duração do atendimento": the time the patient sees, as opposed to the ScheduleBuffer around it.
public sealed record ServiceDuration : IObjectValueObject<ServiceDuration>
{
    public const int MinAllowedMinutes = 1;
    public const int MaxAllowedMinutes = 24 * 60;

    public const string AllRequired = "Informe a duração mínima, a padrão e a máxima do serviço.";
    public const string MinTooSmall = "A duração mínima do serviço deve ser de pelo menos 1 minuto.";
    public const string MaxTooLarge = "A duração máxima do serviço não pode ultrapassar 1440 minutos.";
    public const string MinAboveMax = "A duração mínima do serviço não pode ser maior que a duração máxima.";
    public const string DefaultOutOfRange = "A duração do serviço deve estar entre a duração mínima e a duração máxima.";

    public int MinMinutes { get; }
    public int DefaultMinutes { get; }
    public int MaxMinutes { get; }

    private ServiceDuration(int minMinutes, int defaultMinutes, int maxMinutes)
    {
        MinMinutes = minMinutes;
        DefaultMinutes = defaultMinutes;
        MaxMinutes = maxMinutes;
    }

    public static ParseResult<ServiceDuration> Create(int? minMinutes, int? defaultMinutes, int? maxMinutes)
    {
        if (minMinutes is not { } min || defaultMinutes is not { } standard || maxMinutes is not { } max)
        {
            return ParseResult<ServiceDuration>.Failure(AllRequired);
        }

        if (min < MinAllowedMinutes)
        {
            return ParseResult<ServiceDuration>.Failure(MinTooSmall);
        }

        if (max > MaxAllowedMinutes)
        {
            return ParseResult<ServiceDuration>.Failure(MaxTooLarge);
        }

        if (min > max)
        {
            return ParseResult<ServiceDuration>.Failure(MinAboveMax);
        }

        if (standard < min || standard > max)
        {
            return ParseResult<ServiceDuration>.Failure(DefaultOutOfRange);
        }

        return ParseResult<ServiceDuration>.Success(new ServiceDuration(min, standard, max));
    }
}
