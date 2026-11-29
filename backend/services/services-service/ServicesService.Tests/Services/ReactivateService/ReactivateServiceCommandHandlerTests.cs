using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services.ReactivateService;

namespace ServicesService.Tests.Services.ReactivateService;

public class ReactivateServiceCommandHandlerTests
{
    private readonly IServiceRepository _serviceRepository = Substitute.For<IServiceRepository>();
    private readonly ICategoryRepository _categoryRepository = Substitute.For<ICategoryRepository>();
    private readonly ITagRepository _tagRepository = Substitute.For<ITagRepository>();
    private readonly IUnitOfWork _unitOfWork = Substitute.For<IUnitOfWork>();
    private readonly ReactivateServiceCommandHandler _handler;

    public ReactivateServiceCommandHandlerTests()
    {
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(PersistenceResult.Success(1));
        _handler = new ReactivateServiceCommandHandler(
            _serviceRepository,
            _categoryRepository,
            _tagRepository,
            _unitOfWork);
    }

    private static Service NewInactiveService()
    {
        var service = Service.Create(Guid.NewGuid(), 1, new ServiceData("Limpeza", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(120m, 10m).Value, null, ServiceModality.InPersonOnly)).Value;
        service.Inactivate();
        return service;
    }

    [Fact]
    public async Task Handle_ComServicoIndisponivel_TornaDisponivelEPersiste()
    {
        var service = NewInactiveService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);

        var result = await _handler.Handle(new ReactivateServiceCommand(service.Id), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Status.Should().Be(ServiceStatus.Active);
        await _serviceRepository.Received(1).UpdateAsync(service, Arg.Any<CancellationToken>());
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComServicoJaDisponivel_DevolveOServicoSemSalvarDeNovo()
    {
        var service = Service.Create(Guid.NewGuid(), 1, new ServiceData("Limpeza", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(120m, 10m).Value, null, ServiceModality.InPersonOnly)).Value;
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);

        var result = await _handler.Handle(new ReactivateServiceCommand(service.Id), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Status.Should().Be(ServiceStatus.Active);
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComCategoriaEEtiquetas_DevolveOsNomesNaResposta()
    {
        var category = Category.Create(Guid.NewGuid(), "Hair").Value;
        var tag = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var service = Service.Create(Guid.NewGuid(), 1, new ServiceData("Limpeza", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(120m, 10m).Value, category.Id, ServiceModality.InPersonOnly, TagIds: [tag.Id])).Value;
        service.Inactivate();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _categoryRepository.GetByIdAsync(category.Id, Arg.Any<CancellationToken>()).Returns(category);
        _tagRepository.GetByIdsAsync(Arg.Is<IReadOnlyCollection<Guid>>(ids => ids.SequenceEqual(new[] { tag.Id })), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { tag });

        var result = await _handler.Handle(new ReactivateServiceCommand(service.Id), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.CategoryName.Should().Be("Hair");
        result.Value.Tags.Should().ContainSingle().Which.Name.Should().Be("VIP");
    }

    [Fact]
    public async Task Handle_ComServicoInexistente_DevolveNaoEncontrado()
    {
        var unknownId = Guid.NewGuid();
        _serviceRepository.GetByIdAsync(unknownId, Arg.Any<CancellationToken>()).Returns((Service?)null);

        var result = await _handler.Handle(new ReactivateServiceCommand(unknownId), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Service.NotFound");
    }

    [Fact]
    public async Task Handle_QuandoOSalvamentoFalha_DevolveConflito()
    {
        var service = NewInactiveService();
        _serviceRepository.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "some_other_unique_constraint")));

        var result = await _handler.Handle(new ReactivateServiceCommand(service.Id), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Service.SaveFailed");
    }
}
