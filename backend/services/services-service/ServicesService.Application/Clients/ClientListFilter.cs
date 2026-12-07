using Admin.SharedKernel;

namespace ServicesService.Application.Clients;

public sealed record ClientListFilter(
    int Page,
    int PageSize,
    string? Text,
    string? CpfDigits,
    Status? Status,
    string? PhoneDigits = null,
    Guid? TagId = null,
    int? BirthdayMonth = null,
    IReadOnlyCollection<Guid>? Ids = null) : PageRequest(Page, PageSize);
