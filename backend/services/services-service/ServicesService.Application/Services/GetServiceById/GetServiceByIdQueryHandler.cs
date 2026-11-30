using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.GetServiceById;

public sealed class GetServiceByIdQueryHandler(
    IServiceRepository serviceRepository,
    ICategoryRepository categoryRepository,
    ITagRepository tagRepository) : IQueryHandler<GetServiceByIdQuery, ServiceResponse>
{
    public async Task<Result<ServiceResponse>> Handle(GetServiceByIdQuery query, CancellationToken cancellationToken)
    {
        var service = await serviceRepository.GetByIdAsync(query.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<ServiceResponse>(
                Error.NotFound("Service.NotFound", "O serviço não foi encontrado."));
        }

        var category = service.CategoryId is { } categoryId
            ? await categoryRepository.GetByIdAsync(categoryId, cancellationToken)
            : null;
        var tags = await tagRepository.GetByIdsAsync(service.TagIds, cancellationToken);

        return ServiceResponse.FromService(service, category, tags);
    }
}
