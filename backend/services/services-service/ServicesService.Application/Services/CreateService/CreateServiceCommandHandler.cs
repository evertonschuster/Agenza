using Admin.SharedKernel;
using Microsoft.Extensions.Logging;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.CreateService;

public sealed class CreateServiceCommandHandler : ICommandHandler<CreateServiceCommand, ServiceResponse>
{
    private readonly IServiceRepository _serviceRepository;
    private readonly ICategoryRepository _categoryRepository;
    private readonly ITagRepository _tagRepository;
    private readonly IServiceCodeGenerator _serviceCodeGenerator;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<CreateServiceCommandHandler> _logger;

    public CreateServiceCommandHandler(IServiceRepository serviceRepository, ICategoryRepository categoryRepository, ITagRepository tagRepository, IServiceCodeGenerator serviceCodeGenerator, IUnitOfWork unitOfWork, ILogger<CreateServiceCommandHandler> logger)
    {
        _serviceRepository = serviceRepository;
        _categoryRepository = categoryRepository;
        _tagRepository = tagRepository;
        _serviceCodeGenerator = serviceCodeGenerator;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<Result<ServiceResponse>> Handle(CreateServiceCommand command, CancellationToken cancellationToken)
    {
        if (await _serviceRepository.NameExistsAsync(command.Name, excludeServiceId: null, cancellationToken))
        {
            return Result.Failure<ServiceResponse>(
                Error.Conflict("Service.DuplicateName", $"Já existe um serviço chamado '{command.Name}'."));
        }

        var categoryResult = await FindCategoryAsync(command.CategoryId, cancellationToken);
        if (categoryResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(categoryResult.Error);
        }

        var tagsResult = await FindTagsAsync(command.TagIds, cancellationToken);
        if (tagsResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(tagsResult.Error);
        }

        var serviceResult = await CreateServiceAsync(command, cancellationToken);
        if (serviceResult.IsFailure)
        {
            return Result.Failure<ServiceResponse>(serviceResult.Error);
        }

        var service = serviceResult.Value;
        _serviceRepository.Add(service);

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

    private async Task<Result<IReadOnlyList<Tag>>> FindTagsAsync(IReadOnlyList<Guid>? requestedTagIds, CancellationToken cancellationToken)
    {
        var requested = requestedTagIds ?? [];
        var tagIds = requested.Distinct().ToList();

        var tags = await _tagRepository.GetByIdsAsync(tagIds, cancellationToken);
        if (tags.Count != tagIds.Count)
        {
            return Result.Failure<IReadOnlyList<Tag>>(
                Error.NotFound("Tag.NotFound", "Uma ou mais etiquetas informadas não foram encontradas."));
        }

        return Result.Success(tags);
    }

    private async Task<Result<Service>> CreateServiceAsync(CreateServiceCommand command, CancellationToken cancellationToken)
    {
        // Requested after the checks, so a rejected create does not burn a code.
        var code = await _serviceCodeGenerator.GetNextCodeAsync(cancellationToken);
        var serviceResult = command.ToModel(code);
        if (serviceResult.IsFailure)
        {
            await _unitOfWork.RollbackAsync(cancellationToken);
            return Result.Failure<Service>(serviceResult.Error.ToApplicationError());
        }

        return serviceResult.Value;
    }
}
