namespace ServicesService.Domain.ValueObjects;

// "Tempo de preparo" (before) and "intervalo" (after): they block the professional's schedule and are never shown to the patient.
public sealed record ScheduleBuffer : IObjectValueObject<ScheduleBuffer>
{
    public const int MaxMinutes = 120;

    public const string BeforeInvalid = "O tempo de preparo antes do atendimento deve ser entre 0 e 120 minutos.";
    public const string AfterInvalid = "O intervalo depois do atendimento deve ser entre 0 e 120 minutos.";

    public static ScheduleBuffer None { get; } = new(0, 0);

    public int BeforeMinutes { get; }
    public int AfterMinutes { get; }

    private ScheduleBuffer(int beforeMinutes, int afterMinutes)
    {
        BeforeMinutes = beforeMinutes;
        AfterMinutes = afterMinutes;
    }

    public static ParseResult<ScheduleBuffer> Create(int? beforeMinutes = 0, int? afterMinutes = 0)
    {
        var before = beforeMinutes ?? 0;
        var after = afterMinutes ?? 0;

        if (before is < 0 or > MaxMinutes)
        {
            return ParseResult<ScheduleBuffer>.Failure(BeforeInvalid);
        }

        if (after is < 0 or > MaxMinutes)
        {
            return ParseResult<ScheduleBuffer>.Failure(AfterInvalid);
        }

        return ParseResult<ScheduleBuffer>.Success(new ScheduleBuffer(before, after));
    }
}
