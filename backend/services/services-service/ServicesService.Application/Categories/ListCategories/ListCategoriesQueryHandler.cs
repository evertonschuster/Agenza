using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Categories.ListCategories;

public sealed class ListCategoriesQueryHandler : IQueryHandler<ListCategoriesQuery, PagedResult<CategoryResponse>>
{
    private readonly ICategoryRepository _categoryRepository;

    public ListCategoriesQueryHandler(ICategoryRepository categoryRepository)
    {
        _categoryRepository = categoryRepository;
    }

    public async Task<Result<PagedResult<CategoryResponse>>> Handle(
        ListCategoriesQuery query,
        CancellationToken cancellationToken)
    {
        var filter = query.ToFilter();
        var categories = await _categoryRepository.ListAsync(filter, cancellationToken);
        var response = categories.Map(CategoryResponse.FromCategory);

        return Result.Success(response);
    }
}
