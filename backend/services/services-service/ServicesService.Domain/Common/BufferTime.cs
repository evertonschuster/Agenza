namespace ServicesService.Domain.Common;

// "Tempo de preparo" (before) and "intervalo" (after) around the attended time; never shown to the patient.
public sealed record BufferTime : IObjectValueObject<BufferTime>
{
    public const int MaxMinutes = 120;

    public const string BeforeInvalid = "O tempo de preparo antes do atendimento deve ser entre 0 e 120 minutos.";
    public const string AfterInvalid = "O intervalo depois do atendimento deve ser entre 0 e 120 minutos.";

    public static BufferTime None { get; } = new(0, 0);

    public int BeforeMinutes { get; }
    public int AfterMinutes { get; }

    private BufferTime(int beforeMinutes, int afterMinutes)
    {
        BeforeMinutes = beforeMinutes;
        AfterMinutes = afterMinutes;
    }

    public static ParseResult<BufferTime> Create(int? beforeMinutes = 0, int? afterMinutes = 0)
    {
        var before = beforeMinutes ?? 0;
        var after = afterMinutes ?? 0;

        if (before is < 0 or > MaxMinutes)
        {
            return ParseResult<BufferTime>.Failure(BeforeInvalid);
        }

        if (after is < 0 or > MaxMinutes)
        {
            return ParseResult<BufferTime>.Failure(AfterInvalid);
        }

        return ParseResult<BufferTime>.Success(new BufferTime(before, after));
    }
}
