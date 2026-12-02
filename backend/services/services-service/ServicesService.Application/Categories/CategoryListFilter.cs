using Admin.SharedKernel;

namespace ServicesService.Application.Categories;

public sealed record CategoryListFilter(int Page, int PageSize, string? Text) : PageRequest(Page, PageSize);
