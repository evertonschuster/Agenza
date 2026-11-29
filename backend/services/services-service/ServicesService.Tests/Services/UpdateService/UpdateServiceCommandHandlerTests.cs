using Admin.SharedKernel;
using Microsoft.Extensions.Logging;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services;
using ServicesService.Application.Services.UpdateService;

namespace ServicesService.Tests.Services.UpdateService;

public class UpdateServiceCommandHandlerTests
{
    private readonly IServiceRepository _serviceRepository = Substitute.For<IServiceRepository>();
    private readonly ICategoryRepository _categoryRepository = Substitute.For<ICategoryRepository>();
    private readonly ITagRepository _tagRepository = Substitute.For<ITagRepository>();
    private readonly IUnitOfWork _unitOfWork = Substitute.For<IUnitOfWork>();
    private readonly ILogger<UpdateServiceCommandHandler> _logger =
        Substitute.For<ILogger<UpdateServiceCommandHandler>>();
    private readonly UpdateServiceCommandHandler _handler;

    public UpdateServiceCommandHandlerTests()
    {
        _serviceRepository.NameExistsAsync(Arg.Any<string>(), Arg.Any<Guid?>(), Arg.Any<CancellationToken>())
            .Returns(false);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(PersistenceResult.Success(1));
        _handler = new UpdateServiceCommandHandler(_serviceRepository, _categoryRepository, _tagRepository, _unitOfWork, _logger);
    }

    private static Service ValidService() =>
        Service.Create(Guid.NewGuid(), 1, new ServiceData("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly)).Value;

    private static Service ServiceWithTags(params Guid[] tagIds) =>
        Service.Create(Guid.NewGuid(), 1, new ServiceData("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly, TagIds: tagIds)).Value;

    [Fact]
    public async Task Handle_WithValidCommand_UpdatesAndPersists()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Massage", "Relaxing", ServiceDuration.Create(60, 90, 120).Value, Pricing.Create(90.00m, 25m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Name.Should().Be("Massage");
        result.Value.Duration.DefaultMinutes.Should().Be(90);
        result.Value.Duration.MinMinutes.Should().Be(60);
        result.Value.Duration.MaxMinutes.Should().Be(120);
        result.Value.Pricing.MaxDiscountPercentage.Should().Be(25m);
        await _serviceRepository.Received(1).UpdateAsync(service, Arg.Any<CancellationToken>());
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComModalidade_SubstituiAModalidadeEPersiste()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        var modality = ServiceModality.Create(attendsInPerson: false, attendsOnline: true).Value;

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, modality),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Modality.AttendsInPerson.Should().BeFalse();
        result.Value.Modality.AttendsOnline.Should().BeTrue();
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithValidCategoryAndTags_SetsThemOnTheService()
    {
        var service = ValidService();
        var category = Category.Create(Guid.NewGuid(), "Hair").Value;
        var tag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _categoryRepository.GetByIdAsync(category.Id, Arg.Any<CancellationToken>()).Returns(category);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { tag });

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, category.Id, [tag.Id], ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.CategoryId.Should().Be(category.Id);
        result.Value.CategoryName.Should().Be("Hair");
        result.Value.Tags.Should().ContainSingle(t => t.Id == tag.Id);
        service.TagIds.Should().Equal(tag.Id);
        await _serviceRepository.Received(1).UpdateAsync(service, Arg.Any<CancellationToken>());
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithEmptyTagIds_ClearsExistingTags()
    {
        var tag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var service = ServiceWithTags(tag.Id);
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag>());

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, [], ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Tags.Should().BeEmpty();
        service.TagIds.Should().BeEmpty();
        await _serviceRepository.Received(1).UpdateAsync(service, Arg.Any<CancellationToken>());
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithNullTagIds_LeavesExistingTagsUntouched()
    {
        var tag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var service = ServiceWithTags(tag.Id);
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { tag });

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Tags.Should().ContainSingle(t => t.Id == tag.Id);
        service.TagIds.Should().ContainSingle().Which.Should().Be(tag.Id);
        await _serviceRepository.Received(1).UpdateAsync(service, Arg.Any<CancellationToken>());
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithUnknownServiceId_ReturnsNotFound()
    {
        var unknownId = Guid.NewGuid();
        _serviceRepository.GetByIdAsync(unknownId, Arg.Any<CancellationToken>()).Returns((Service?)null);

        var result = await _handler.Handle(
            new UpdateServiceCommand(unknownId, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Service.NotFound");
        await _serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_RenamingToAnotherServicesName_ReturnsConflict()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _serviceRepository.NameExistsAsync("Massage", service.Id, Arg.Any<CancellationToken>()).Returns(true);

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Massage", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateName");
        await _serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithUnknownCategoryId_ReturnsNotFound()
    {
        var service = ValidService();
        var categoryId = Guid.NewGuid();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _categoryRepository.GetByIdAsync(categoryId, Arg.Any<CancellationToken>()).Returns((Category?)null);

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, categoryId, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Category.NotFound");
        await _serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComEtiquetaInexistente_RecusaSemAlterarAsEtiquetasDoServico()
    {
        var kept = Guid.NewGuid();
        var service = ServiceWithTags(kept);
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag>());

        var result = await _handler.Handle(
            CommandFor(service) with { TagIds = [Guid.NewGuid()] },
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Tag.NotFound");
        service.TagIds.Should().Equal(kept);
        await _serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComNomeInvalidoEEtiquetasNovas_NaoAlteraAsEtiquetasDoServico()
    {
        var kept = Guid.NewGuid();
        var other = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var service = ServiceWithTags(kept);
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { other });

        var result = await _handler.Handle(
            CommandFor(service) with { Name = "  ", TagIds = [other.Id] },
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        service.TagIds.Should().Equal(kept);
        await _serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithAnInvalidName_ReturnsTheDomainErrorAndPersistsNothing()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "  ", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        service.Name.Should().Be("Haircut");
        await _serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithConcurrentDuplicateNameAtSaveTime_ReturnsConflict()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "IX_Services_TenantId_NameNormalized")));

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateName");
    }

    [Fact]
    public async Task Handle_WithConcurrentDuplicateCodeAtSaveTime_ReturnsDuplicateCodeConflict()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "IX_Services_TenantId_Code")));

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateCode");
    }

    [Fact]
    public async Task Handle_WithUnrecognizedConstraintAtSaveTime_ReturnsGenericConflictNotDuplicateName()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "some_other_unique_constraint")));

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.DuplicateConflict");
    }

    [Fact]
    public async Task Handle_WithServiceChangedSinceItWasLoaded_ReturnsConcurrentUpdateConflict()
    {
        var service = ValidService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(new PersistenceError(PersistenceErrorKind.ConcurrencyConflict, null)));

        var result = await _handler.Handle(
            new UpdateServiceCommand(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly),
            CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.ConcurrentUpdate");
    }

    private static UpdateServiceCommand CommandFor(Service service) =>
        new(service.Id, "Haircut", null, ServiceDuration.Create(15, 30, 60).Value, Pricing.Create(45.50m, 10m).Value, null, null, ServiceModality.InPersonOnly);

    private static void Prepare(Service service, PatientGuidance? guidance, int? returnDays) =>
        service.Update(new ServiceData("Haircut", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(45.50m, 10m).Value, null, ServiceModality.InPersonOnly, guidance, returnDays));

    private async Task<Result<ServiceResponse>> Send(Service service, UpdateServiceCommand command)
    {
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);

        return await _handler.Handle(command, CancellationToken.None);
    }

    [Fact]
    public async Task Handle_InformandoOrientacoesERetorno_SubstituiOsAtuais()
    {
        var service = ValidService();
        Prepare(service, PatientGuidance.Create("Antes", "Depois").Value, 30);

        var result = await Send(service, CommandFor(service) with { PatientGuidance = PatientGuidance.Create("Jejum.", "Evite anti-inflamatório.").Value, ReturnSuggestionDays = 15 });

        result.IsSuccess.Should().BeTrue();
        result.Value.PatientGuidance.Before.Should().Be("Jejum.");
        result.Value.PatientGuidance.After.Should().Be("Evite anti-inflamatório.");
        result.Value.ReturnSuggestionDays.Should().Be(15);
    }

    [Fact]
    public async Task Handle_SemInformarOrientacoesNemRetorno_RemoveOrientacoesETornaAvulso()
    {
        var service = ValidService();
        Prepare(service, PatientGuidance.Create("Antes", "Depois").Value, 30);

        var result = await Send(service, CommandFor(service));

        result.IsSuccess.Should().BeTrue();
        result.Value.PatientGuidance.Should().Be(PatientGuidance.None);
        result.Value.ReturnSuggestionDays.Should().BeNull();
    }

    [Fact]
    public async Task Handle_ComRetornoInvalido_NaoPersiste()
    {
        var service = ValidService();

        var result = await Send(service, CommandFor(service) with { ReturnSuggestionDays = 731 });

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.ReturnSuggestionInvalid");
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_InformandoPreparoEIntervalo_SubstituiOsAtuais()
    {
        var service = ValidService();

        var result = await Send(service, CommandFor(service) with { ScheduleBuffer = ScheduleBuffer.Create(15, 10).Value });

        result.IsSuccess.Should().BeTrue();
        result.Value.ScheduleBuffer.BeforeMinutes.Should().Be(15);
        result.Value.ScheduleBuffer.AfterMinutes.Should().Be(10);
    }

    [Fact]
    public async Task Handle_SemInformarPreparoNemIntervalo_RemoveOsAtuais()
    {
        var service = ValidService();
        await Send(service, CommandFor(service) with { ScheduleBuffer = ScheduleBuffer.Create(15, 10).Value });

        var result = await Send(service, CommandFor(service));

        result.IsSuccess.Should().BeTrue();
        result.Value.ScheduleBuffer.Should().Be(ScheduleBuffer.None);
    }

    [Fact]
    public async Task Handle_ComTempoBloqueadoAcimaDeUmDia_RecusaENaoPersiste()
    {
        var service = ValidService();
        var command = CommandFor(service) with
        {
            Duration = ServiceDuration.Create(15, 30, 1440).Value,
            ScheduleBuffer = ScheduleBuffer.Create(0, 1).Value,
        };

        var result = await Send(service, command);

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.BlockedTimeTooLong");
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }
}
