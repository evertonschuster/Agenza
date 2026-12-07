using Admin.SharedKernel;

namespace ServicesService.Application.Services;

public sealed record ServiceListFilter(
    int Page,
    int PageSize,
    string? Text,
    Guid? CategoryId,
    Guid? TagId,
    int? Code,
    Status? Status,
    IReadOnlyCollection<Guid>? Ids = null) : PageRequest(Page, PageSize);
