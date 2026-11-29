using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.DeactivateService;

public sealed class DeactivateServiceCommandHandler : ICommandHandler<DeactivateServiceCommand, ServiceResponse>
{
    private readonly IServiceRepository _serviceRepository;
    private readonly ICategoryRepository _categoryRepository;
    private readonly ITagRepository _tagRepository;
    private readonly IUnitOfWork _unitOfWork;

    public DeactivateServiceCommandHandler(IServiceRepository serviceRepository, ICategoryRepository categoryRepository, ITagRepository tagRepository, IUnitOfWork unitOfWork)
    {
        _serviceRepository = serviceRepository;
        _categoryRepository = categoryRepository;
        _tagRepository = tagRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<ServiceResponse>> Handle(DeactivateServiceCommand command, CancellationToken cancellationToken)
    {
        var service = await _serviceRepository.GetByIdAsync(command.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<ServiceResponse>(
                Error.NotFound("Service.NotFound", $"Serviço '{command.ServiceId}' não foi encontrado."));
        }

        if (service.Status == ServiceStatus.Inactive)
        {
            return await ToResponseAsync(service, cancellationToken);
        }

        var transitionResult = service.Inactivate();
        if (transitionResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(transitionResult.Error.ToApplicationError());
        }

        await _serviceRepository.UpdateAsync(service, cancellationToken);

        var saveResult = await _unitOfWork.SaveChangesAsync(cancellationToken);
        if (saveResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(Error.Conflict(
                "Service.SaveFailed",
                "Não foi possível salvar o serviço. Tente novamente."));
        }

        return await ToResponseAsync(service, cancellationToken);
    }

    private async Task<ServiceResponse> ToResponseAsync(Service service, CancellationToken cancellationToken)
    {
        var category = await FindCategoryAsync(service.CategoryId, cancellationToken);
        var tags = await FindTagsAsync(service, cancellationToken);

        return ServiceResponse.FromService(service, category, tags);
    }

    private async Task<Category?> FindCategoryAsync(Guid? categoryId, CancellationToken cancellationToken)
    {
        if (categoryId is not { } id)
        {
            return null;
        }

        return await _categoryRepository.GetByIdAsync(id, cancellationToken);
    }

    private async Task<IReadOnlyList<Tag>> FindTagsAsync(Service service, CancellationToken cancellationToken)
    {
        return await _tagRepository.GetByIdsAsync(service.TagIds, cancellationToken);
    }
}
