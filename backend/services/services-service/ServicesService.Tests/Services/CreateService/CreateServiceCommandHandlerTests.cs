using Admin.SharedKernel;
using Microsoft.Extensions.Logging;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services;
using ServicesService.Application.Services.CreateService;

namespace ServicesService.Tests.Services.CreateService;

public class CreateServiceCommandHandlerTests
{
    private readonly IServiceRepository _serviceRepository = Substitute.For<IServiceRepository>();
    private readonly ICategoryRepository _categoryRepository = Substitute.For<ICategoryRepository>();
    private readonly ITagRepository _tagRepository = Substitute.For<ITagRepository>();
    private readonly IServiceCodeGenerator _serviceCodeGenerator = Substitute.For<IServiceCodeGenerator>();
    private readonly IUnitOfWork _unitOfWork = Substitute.For<IUnitOfWork>();
    private readonly ILogger<CreateServiceCommandHandler> _logger =
        Substitute.For<ILogger<CreateServiceCommandHandler>>();
    private readonly CreateServiceCommandHandler _handler;
    private Service? _added;

    public CreateServiceCommandHandlerTests()
    {
        _serviceRepository.When(repository => repository.Add(Arg.Any<Service>()))
            .Do(call => _added = call.Arg<Service>());
        _serviceRepository.GetByIdAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>())
            .Returns(_ => _added);
        _serviceRepository.NameExistsAsync(Arg.Any<string>(), Arg.Any<Guid?>(), Arg.Any<CancellationToken>())
            .Returns(false);
        _serviceCodeGenerator.GetNextCodeAsync(Arg.Any<CancellationToken>()).Returns(1);
        var loader = new ServiceRelationshipLoader(_categoryRepository, _tagRepository);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(PersistenceResult.Success(1));
        _handler = new CreateServiceCommandHandler(
            _serviceRepository, loader, _serviceCodeGenerator, _unitOfWork, _logger);
    }

    private static CreateServiceCommand ValidCommand() =>
        new("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly);

    [Fact]
    public async Task Handle_WithValidCommand_PersistsAndReturnsTheService()
    {
        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", "A classic cut", ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        var createdService = result.Value!;
        createdService.Name.Should().Be("Haircut");
        createdService.Code.Should().Be(1);
        createdService.Duration.MinMinutes.Should().Be(15);
        createdService.Duration.MaxMinutes.Should().Be(60);
        createdService.Pricing.MaxDiscountPercentage.Should().Be(10m);
        createdService.CategoryId.Should().BeNull();
        createdService.CategoryName.Should().BeNull();
        createdService.Tags.Should().BeEmpty();
        await _serviceCodeGenerator.Received(1).GetNextCodeAsync(Arg.Any<CancellationToken>());
        _serviceRepository.Received(1).Add(
            Arg.Is<Service>(service => service != null && service.Id == createdService.Id));
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComModalidadeOnline_CriaOServicoComAModalidadeInformada()
    {
        var modality = ServiceModality.Create(attendsInPerson: true, attendsOnline: true).Value;

        var result = await _handler.Handle(
            new CreateServiceCommand("Terapia", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, modality),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Modality.AttendsInPerson.Should().BeTrue();
        result.Value.Modality.AttendsOnline.Should().BeTrue();
    }

    [Fact]
    public async Task Handle_WithValidCategoryAndTags_SetsThemOnTheService()
    {
        var category = Category.Create(Guid.NewGuid(), "Hair").Value;
        var tag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        _categoryRepository.GetByIdAsync(category.Id, Arg.Any<CancellationToken>()).Returns(category);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { tag });

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, category.Id, [tag.Id], ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.CategoryId.Should().Be(category.Id);
        result.Value.Tags.Should().ContainSingle(t => t.Id == tag.Id);
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithDuplicateName_ReturnsConflictAndDoesNotGenerateACode()
    {
        _serviceRepository.NameExistsAsync("Haircut", null, Arg.Any<CancellationToken>()).Returns(true);

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateName");
        await _serviceCodeGenerator.DidNotReceive().GetNextCodeAsync(Arg.Any<CancellationToken>());
        _serviceRepository.DidNotReceive().Add(Arg.Any<Service>());
    }

    [Fact]
    public async Task Handle_WithUnknownCategoryId_ReturnsNotFoundAndDoesNotGenerateACode()
    {
        var categoryId = Guid.NewGuid();
        _categoryRepository.GetByIdAsync(categoryId, Arg.Any<CancellationToken>()).Returns((Category?)null);

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, categoryId, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Category.NotFound");
        await _serviceCodeGenerator.DidNotReceive().GetNextCodeAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithUnknownTagId_ReturnsNotFound()
    {
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag>());

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, [Guid.NewGuid()], ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Tag.NotFound");
    }

    [Fact]
    public async Task Handle_WithValidCategory_LoadsItExactlyOnce()
    {
        var category = Category.Create(Guid.NewGuid(), "Hair").Value;
        _categoryRepository.GetByIdAsync(category.Id, Arg.Any<CancellationToken>()).Returns(category);

        await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, category.Id, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        await _categoryRepository.Received(1).GetByIdAsync(category.Id, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithConcurrentDuplicateNameAtSaveTime_ReturnsConflict()
    {
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "IX_Services_TenantId_NameNormalized")));

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateName");
    }

    [Fact]
    public async Task Handle_WithConcurrentDuplicateCodeAtSaveTime_ReturnsDuplicateCodeConflict()
    {
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "IX_Services_TenantId_Code")));

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateCode");
    }

    [Fact]
    public async Task Handle_WhenDomainRejectsAfterCodeGeneration_RollsBackTheAmbientTransactionAndDoesNotSave()
    {
        // Empty name only reaches Domain by bypassing CreateServiceCommandValidator, same trick as
        // ProvisionTenantCommandHandlerTests.Handle_WithBlankTenantName_ReturnsFailure - unit tests call
        // the handler directly and never run FluentValidation.
        var result = await _handler.Handle(
            new CreateServiceCommand("", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.Invalid");
        await _serviceCodeGenerator.Received(1).GetNextCodeAsync(Arg.Any<CancellationToken>());
        await _unitOfWork.Received(1).RollbackAsync(Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
        _serviceRepository.DidNotReceive().Add(Arg.Any<Service>());
    }

    [Fact]
    public async Task Handle_WithUnrecognizedConstraintAtSaveTime_ReturnsGenericConflictNotDuplicateName()
    {
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "some_other_unique_constraint")));

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateConflict");
    }

    [Fact]
    public async Task Handle_QuandoOServicoSomeDepoisDeSalvar_DevolveNaoEncontrado()
    {
        _serviceRepository.GetByIdAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>()).Returns((Service?)null);

        var result = await _handler.Handle(
            new CreateServiceCommand("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ServicePricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.NotFound");
    }

    [Fact]
    public async Task Handle_ComPreparoEIntervalo_GuardaEDevolveOsDois()
    {
        var command = ValidCommand() with { ScheduleBuffer = ScheduleBuffer.Create(10, 5).Value };

        var result = await _handler.Handle(command, CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.ScheduleBuffer.BeforeMinutes.Should().Be(10);
        result.Value.ScheduleBuffer.AfterMinutes.Should().Be(5);
    }

    [Fact]
    public async Task Handle_SemPreparoNemIntervalo_NaoReservaTempoAlemDaDuracao()
    {
        var result = await _handler.Handle(ValidCommand(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.ScheduleBuffer.Should().Be(ScheduleBuffer.None);
    }
}
