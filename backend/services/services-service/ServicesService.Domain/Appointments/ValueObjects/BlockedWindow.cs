namespace ServicesService.Domain.Appointments;

public sealed record BlockedWindow(DateTimeOffset From, DateTimeOffset Until)
{
    public static BlockedWindow Of(DateTimeOffset startsAt, int beforeMinutes, int defaultMinutes, int afterMinutes)
    {
        var startsBefore = startsAt.AddMinutes(-beforeMinutes);
        var endsAfter = startsAt.AddMinutes(defaultMinutes + afterMinutes);

        return new BlockedWindow(startsBefore, endsAfter);
    }
}
