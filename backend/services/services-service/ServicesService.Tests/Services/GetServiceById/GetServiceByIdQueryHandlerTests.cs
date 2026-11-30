using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services.GetServiceById;

namespace ServicesService.Tests.Services.GetServiceById;

public sealed class GetServiceByIdQueryHandlerTests
{
    private readonly IServiceRepository _services = Substitute.For<IServiceRepository>();
    private readonly ICategoryRepository _categories = Substitute.For<ICategoryRepository>();
    private readonly ITagRepository _tags = Substitute.For<ITagRepository>();
    private readonly GetServiceByIdQueryHandler _handler;

    public GetServiceByIdQueryHandlerTests()
    {
        _handler = new GetServiceByIdQueryHandler(_services, _categories, _tags);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Consulta_DevolveOCadastroCompletoComCategoriaEEtiquetasOrdenadas(bool inactive)
    {
        var category = Category.Create(Guid.NewGuid(), "Consultas").Value;
        var vip = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var allergy = Tag.Create(Guid.NewGuid(), "Alergia", TagColor.Create("#ef4444").Value, null).Value;
        var service = NewService(category.Id, vip.Id, allergy.Id);
        if (inactive)
        {
            service.Inactivate();
        }

        _services.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _categories.GetByIdAsync(category.Id, Arg.Any<CancellationToken>()).Returns(category);
        _tags.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([vip, allergy]);

        var result = await _handler.Handle(new GetServiceByIdQuery(service.Id), TestContext.Current.CancellationToken);

        result.IsSuccess.Should().BeTrue();
        var response = result.Value;
        response.Id.Should().Be(service.Id);
        response.Code.Should().Be(7);
        response.Name.Should().Be("Consulta");
        response.Description.Should().Be("Avaliação inicial");
        response.Duration.Should().Be(service.Duration);
        response.Pricing.Should().Be(service.Pricing);
        response.ScheduleBuffer.Should().Be(service.ScheduleBuffer);
        response.Modality.Should().Be(service.Modality);
        response.PatientGuidance.Should().Be(service.PatientGuidance);
        response.ReturnSuggestionDays.Should().Be(30);
        response.CategoryId.Should().Be(category.Id);
        response.CategoryName.Should().Be("Consultas");
        response.Status.Should().Be(inactive ? ServiceStatus.Inactive : ServiceStatus.Active);
        response.Tags.Select(tag => (tag.Id, tag.Name, tag.Color)).Should().Equal(
            (allergy.Id, "Alergia", "#ef4444"), (vip.Id, "VIP", "#0d9488"));
        await _tags.Received(1).GetByIdsAsync(
            Arg.Is<IReadOnlyCollection<Guid>>(ids => ids.SequenceEqual(service.TagIds)), TestContext.Current.CancellationToken);
        await _services.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Consulta_SemCategoriaNemEtiquetas_DevolveOsCamposVazios()
    {
        var service = NewService(null);
        _services.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _tags.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([]);

        var result = await _handler.Handle(new GetServiceByIdQuery(service.Id), TestContext.Current.CancellationToken);

        result.Value.CategoryId.Should().BeNull();
        result.Value.CategoryName.Should().BeNull();
        result.Value.Tags.Should().BeEmpty();
        await _categories.DidNotReceive().GetByIdAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Consulta_ComReferenciasExcluidas_DevolveOServicoSemOsDadosExcluidos()
    {
        var service = NewService(Guid.NewGuid(), Guid.NewGuid());
        _services.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);
        _categories.GetByIdAsync(service.CategoryId!.Value, Arg.Any<CancellationToken>()).Returns((Category?)null);
        _tags.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([]);

        var result = await _handler.Handle(new GetServiceByIdQuery(service.Id), TestContext.Current.CancellationToken);

        result.IsSuccess.Should().BeTrue();
        result.Value.CategoryId.Should().Be(service.CategoryId);
        result.Value.CategoryName.Should().BeNull();
        result.Value.Tags.Should().BeEmpty();
    }

    [Fact]
    public async Task Consulta_ComIdNaoEncontrado_RecusaSemCarregarReferencias()
    {
        var id = Guid.NewGuid();
        _services.GetByIdAsync(id, Arg.Any<CancellationToken>()).Returns((Service?)null);

        var result = await _handler.Handle(new GetServiceByIdQuery(id), TestContext.Current.CancellationToken);

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Service.NotFound");
        result.Error.Type.Should().Be(ErrorType.NotFound);
        await _categories.DidNotReceive().GetByIdAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>());
        await _tags.DidNotReceive().GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>());
    }

    private static Service NewService(Guid? categoryId, params Guid[] tagIds) => Service.Create(
        Guid.NewGuid(), 7, new ServiceData(
            "Consulta", "Avaliação inicial", ServiceDuration.Create(30, 50, 60).Value,
            ScheduleBuffer.Create(5, 10).Value, Pricing.Create(150.50m, 10).Value, categoryId,
            ServiceModality.Create(true, true).Value, PatientGuidance.Create("Trazer exames", "Repouso").Value,
            30, tagIds)).Value;
}
