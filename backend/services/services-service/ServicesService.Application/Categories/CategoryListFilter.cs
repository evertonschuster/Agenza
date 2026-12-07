using Admin.SharedKernel;

namespace ServicesService.Application.Categories;

public sealed record CategoryListFilter(int Page, int PageSize, string? Text, IReadOnlyCollection<Guid>? Ids = null)
    : PageRequest(Page, PageSize);
