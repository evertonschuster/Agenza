using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services;

public static class ServiceReferenceExtensions
{
    public static async Task<Result<Category?>> FindOptionalAsync(
        this ICategoryRepository categoryRepository,
        Guid? categoryId,
        CancellationToken cancellationToken)
    {
        if (categoryId is not { } id)
        {
            return Result.Success<Category?>(null);
        }

        var category = await categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category is null)
        {
            return Result.Failure<Category?>(
                Error.NotFound("Category.NotFound", $"Categoria '{id}' não foi encontrada."));
        }

        return category;
    }

    public static async Task<Result<IReadOnlyList<Tag>>> FindAllAsync(
        this ITagRepository tagRepository,
        IReadOnlyCollection<Guid> requestedTagIds,
        CancellationToken cancellationToken)
    {
        var tagIds = requestedTagIds.Distinct().ToList();

        var tags = await tagRepository.GetByIdsAsync(tagIds, cancellationToken);
        if (tags.Count != tagIds.Count)
        {
            return Result.Failure<IReadOnlyList<Tag>>(
                Error.NotFound("Tag.NotFound", "Uma ou mais etiquetas informadas não foram encontradas."));
        }

        return Result.Success(tags);
    }

    public static async Task<ServiceResponse> ToResponseAsync(
        this Service service,
        ICategoryRepository categoryRepository,
        ITagRepository tagRepository,
        CancellationToken cancellationToken)
    {
        Category? category = null;
        if (service.CategoryId is { } categoryId)
        {
            category = await categoryRepository.GetByIdAsync(categoryId, cancellationToken);
        }

        var tags = await tagRepository.GetByIdsAsync(service.TagIds, cancellationToken);

        return ServiceResponse.FromService(service, category, tags);
    }
}
