namespace ServicesService.Domain.Appointments;

// The service's preparation (before) and interval (after) as they were when the appointment was booked.
public sealed record BookedBuffer : IObjectValueObject<BookedBuffer>
{
    public const string Invalid = "O tempo de preparo e o intervalo do atendimento não podem ser negativos.";

    public int BeforeMinutes { get; }
    public int AfterMinutes { get; }

    private BookedBuffer(int beforeMinutes, int afterMinutes)
    {
        BeforeMinutes = beforeMinutes;
        AfterMinutes = afterMinutes;
    }

    public static ParseResult<BookedBuffer> Create(int? beforeMinutes = 0, int? afterMinutes = 0)
    {
        var before = beforeMinutes ?? 0;
        var after = afterMinutes ?? 0;

        if (before < 0 || after < 0)
        {
            return ParseResult<BookedBuffer>.Failure(Invalid);
        }

        return ParseResult<BookedBuffer>.Success(new BookedBuffer(before, after));
    }
}
