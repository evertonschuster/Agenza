namespace ServicesService.Domain.Appointments;

public sealed record BlockedWindow(DateTimeOffset From, DateTimeOffset Until)
{
    public static BlockedWindow Of(DateTimeOffset startsAt, int beforeMinutes, int defaultMinutes, int afterMinutes)
    {
        return new BlockedWindow(startsAt.AddMinutes(-beforeMinutes), startsAt.AddMinutes(defaultMinutes + afterMinutes));
    }
}
