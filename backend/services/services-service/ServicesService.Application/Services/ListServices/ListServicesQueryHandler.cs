using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.ListServices;

public sealed class ListServicesQueryHandler : IQueryHandler<ListServicesQuery, PagedResult<ServiceResponse>>
{
    private readonly IServiceRepository _serviceRepository;
    private readonly ICategoryRepository _categoryRepository;
    private readonly ITagRepository _tagRepository;

    public ListServicesQueryHandler(IServiceRepository serviceRepository, ICategoryRepository categoryRepository, ITagRepository tagRepository)
    {
        _serviceRepository = serviceRepository;
        _categoryRepository = categoryRepository;
        _tagRepository = tagRepository;
    }

    public async Task<Result<PagedResult<ServiceResponse>>> Handle(ListServicesQuery query, CancellationToken cancellationToken)
    {
        var filter = query.ToFilter();
        var services = await _serviceRepository.ListAsync(filter, cancellationToken);

        var categoriesById = await FindCategoriesByIdAsync(services.Items, cancellationToken);
        var tagsById = await FindTagsByIdAsync(services.Items, cancellationToken);

        var items = services.Items
            .Select(service => ToResponse(service, categoriesById, tagsById))
            .ToList();

        var page = new PagedResult<ServiceResponse>(items, services.TotalCount, services.Page, services.PageSize);

        return Result.Success(page);
    }

    private async Task<Dictionary<Guid, Category>> FindCategoriesByIdAsync(IReadOnlyList<Service> services, CancellationToken cancellationToken)
    {
        var categoryIds = services
            .Where(service => service.CategoryId is not null)
            .Select(service => service.CategoryId!.Value)
            .Distinct()
            .ToList();

        var categories = await _categoryRepository.GetByIdsAsync(categoryIds, cancellationToken);

        return categories.ToDictionary(category => category.Id);
    }

    private async Task<Dictionary<Guid, Tag>> FindTagsByIdAsync(IReadOnlyList<Service> services, CancellationToken cancellationToken)
    {
        var tagIds = services
            .SelectMany(service => service.TagIds)
            .Distinct()
            .ToList();

        var tags = await _tagRepository.GetByIdsAsync(tagIds, cancellationToken);

        return tags.ToDictionary(tag => tag.Id);
    }

    private static ServiceResponse ToResponse(Service service, IReadOnlyDictionary<Guid, Category> categoriesById, IReadOnlyDictionary<Guid, Tag> tagsById)
    {
        Category? category = null;
        if (service.CategoryId is { } categoryId)
        {
            categoriesById.TryGetValue(categoryId, out category);
        }

        var tags = new List<Tag>();
        foreach (var tagId in service.TagIds)
        {
            if (tagsById.TryGetValue(tagId, out var tag))
            {
                tags.Add(tag);
            }
        }

        return ServiceResponse.FromService(service, category, tags);
    }
}
