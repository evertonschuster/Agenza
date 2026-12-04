namespace ServicesService.Application.Common;

public static class StatusFilterExtensions
{
    public static Status? ToStatus(this StatusFilter filter)
    {
        return filter switch
        {
            StatusFilter.Active => Status.Active,
            StatusFilter.Inactive => Status.Inactive,
            StatusFilter.All => null,
            _ => throw new ArgumentOutOfRangeException(nameof(filter), filter, null),
        };
    }

    public static Status? ToStatus(this StatusFilter? filter, StatusFilter defaultFilter)
    {
        return (filter ?? defaultFilter).ToStatus();
    }
}
