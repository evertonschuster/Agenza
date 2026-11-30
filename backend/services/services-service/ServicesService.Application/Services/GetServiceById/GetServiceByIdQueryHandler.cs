using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.GetServiceById;

public sealed class GetServiceByIdQueryHandler(
    IServiceRepository serviceRepository,
    ICategoryRepository categoryRepository,
    ITagRepository tagRepository)
    : IQueryHandler<GetServiceByIdQuery, ServiceResponse>
{
    public async Task<Result<ServiceResponse>> Handle(GetServiceByIdQuery query, CancellationToken cancellationToken)
    {
        var service = await serviceRepository.GetByIdAsync(query.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<ServiceResponse>(Error.NotFound("Service.NotFound", "O serviço não foi encontrado."));
        }

        var category = await GetCategoryAsync(service, cancellationToken);
        var tags = await GetTagsAsync(service, cancellationToken);

        return ServiceResponse.FromService(service, category, tags);
    }

    private async Task<Category?> GetCategoryAsync(Service service, CancellationToken cancellationToken)
    {
        if (service.CategoryId is not { } categoryId)
        {
            return null;
        }

        return await categoryRepository.GetByIdAsync(categoryId, cancellationToken);
    }

    private Task<IReadOnlyList<Tag>> GetTagsAsync(Service service, CancellationToken cancellationToken)
    {
        return tagRepository.GetByIdsAsync(service.TagIds, cancellationToken);
    }
}
