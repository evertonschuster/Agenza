using Admin.SharedKernel;
using Microsoft.Extensions.Logging;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.UpdateService;

public sealed class UpdateServiceCommandHandler : ICommandHandler<UpdateServiceCommand, ServiceResponse>
{
    private readonly IServiceRepository _serviceRepository;
    private readonly ICategoryRepository _categoryRepository;
    private readonly ITagRepository _tagRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<UpdateServiceCommandHandler> _logger;

    public UpdateServiceCommandHandler(IServiceRepository serviceRepository, ICategoryRepository categoryRepository, ITagRepository tagRepository, IUnitOfWork unitOfWork, ILogger<UpdateServiceCommandHandler> logger)
    {
        _serviceRepository = serviceRepository;
        _categoryRepository = categoryRepository;
        _tagRepository = tagRepository;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<Result<ServiceResponse>> Handle(UpdateServiceCommand command, CancellationToken cancellationToken)
    {
        var service = await _serviceRepository.GetByIdAsync(command.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<ServiceResponse>(
                Error.NotFound("Service.NotFound", $"Serviço '{command.ServiceId}' não foi encontrado."));
        }

        if (await _serviceRepository.NameExistsAsync(command.Name, command.ServiceId, cancellationToken))
        {
            return Result.Failure<ServiceResponse>(
                Error.Conflict("Service.DuplicateName", $"Já existe um serviço chamado '{command.Name}'."));
        }

        var categoryResult = await FindCategoryAsync(command.CategoryId, cancellationToken);
        if (categoryResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(categoryResult.Error);
        }

        var tagsResult = await FindTagsAsync(service, command.TagIds, cancellationToken);
        if (tagsResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(tagsResult.Error);
        }

        var tagIds = tagsResult.Value
            .Select(tag => tag.Id)
            .ToList();
        var data = command.ToData(tagIds);
        var updateResult = service.Update(data);
        if (updateResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(updateResult.Error.ToApplicationError());
        }

        await _serviceRepository.UpdateAsync(service, cancellationToken);

        var saveResult = await _unitOfWork.SaveChangesAsync(cancellationToken);
        if (saveResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(
                ServicePersistenceErrorMapper.Map(saveResult.Error, command.Name, _logger));
        }

        return ServiceResponse.FromService(service, categoryResult.Value, tagsResult.Value);
    }

    private async Task<Result<Category?>> FindCategoryAsync(Guid? categoryId, CancellationToken cancellationToken)
    {
        if (categoryId is not { } id)
        {
            return Result.Success<Category?>(null);
        }

        var category = await _categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category is null)
        {
            return Result.Failure<Category?>(
                Error.NotFound("Category.NotFound", $"Categoria '{id}' não foi encontrada."));
        }

        return category;
    }

    private async Task<Result<IReadOnlyList<Tag>>> FindTagsAsync(Service service, IReadOnlyList<Guid>? requestedTagIds, CancellationToken cancellationToken)
    {
        var requested = requestedTagIds ?? service.TagIds;
        var tagIds = requested.Distinct().ToList();

        var tags = await _tagRepository.GetByIdsAsync(tagIds, cancellationToken);
        if (tags.Count != tagIds.Count)
        {
            return Result.Failure<IReadOnlyList<Tag>>(
                Error.NotFound("Tag.NotFound", "Uma ou mais etiquetas informadas não foram encontradas."));
        }

        return Result.Success(tags);
    }
}
