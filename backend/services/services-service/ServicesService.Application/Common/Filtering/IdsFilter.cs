using Admin.SharedKernel;

namespace ServicesService.Application.Common.Filtering;

public static class IdsFilter
{
    public const int MaxIds = PageRequest.MaxPageSize;
    public const string TooManyCode = "Filter.IdsTooMany";
}
