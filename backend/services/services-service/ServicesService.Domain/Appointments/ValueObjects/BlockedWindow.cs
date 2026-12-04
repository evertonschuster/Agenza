namespace ServicesService.Domain.Appointments;

public sealed record BlockedWindow(DateTimeOffset From, DateTimeOffset Until)
{
    // The most the agenda blocks for one appointment: the service rule that keeps its longest duration plus preparation and interval within a day.
    public const int MaxMinutes = 1440;

    public static BlockedWindow Of(DateTimeOffset startsAt, int beforeMinutes, int defaultMinutes, int afterMinutes)
    {
        var startsBefore = startsAt.AddMinutes(-beforeMinutes);
        var endsAfter = startsAt.AddMinutes(defaultMinutes + afterMinutes);

        return new BlockedWindow(startsBefore, endsAfter);
    }
}
