using Admin.SharedKernel;
using ServicesService.Application.Common.Filtering;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services;
using ServicesService.Application.Services.ListServices;

namespace ServicesService.Tests.Services.ListServices;

public class ListServicesQueryHandlerTests
{
    private readonly ICategoryRepository _categoryRepository = Substitute.For<ICategoryRepository>();
    private readonly ITagRepository _tagRepository = Substitute.For<ITagRepository>();

    private ListServicesQueryHandler CreateHandler(out IServiceRepository serviceRepository)
    {
        serviceRepository = Substitute.For<IServiceRepository>();
        Returns(serviceRepository, [], 0);
        _categoryRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Category>());
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag>());
        return new ListServicesQueryHandler(serviceRepository, _categoryRepository, _tagRepository);
    }

    private static void Returns(IServiceRepository serviceRepository, IReadOnlyList<Service> services, int totalCount)
    {
        serviceRepository
            .ListAsync(Arg.Any<ServiceListFilter>(), Arg.Any<CancellationToken>())
            .Returns(callInfo =>
            {
                var filter = callInfo.Arg<ServiceListFilter>();
                return Task.FromResult(new PagedResult<Service>(services, totalCount, filter.Page, filter.PageSize));
            });
    }

    private static Service NewService(string name, Guid? categoryId, int code, params Guid[] tagIds)
    {
        return Service.Create(Guid.NewGuid(), code, new ServiceData(name, null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, Pricing.Create(45.50m, 10m).Value, categoryId, ServiceModality.InPersonOnly, TagIds: tagIds)).Value;
    }

    [Fact]
    public async Task Handle_ReturnsServicesFromTheRepository()
    {
        var handler = CreateHandler(out var serviceRepository);
        Returns(serviceRepository, [NewService("Haircut", null, 1)], 1);

        var result = await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Should().ContainSingle().Which.Name.Should().Be("Haircut");
        result.Value.TotalCount.Should().Be(1);
    }

    [Fact]
    public async Task Handle_WithAServiceWithoutACategory_ReturnsNoCategoryName()
    {
        var handler = CreateHandler(out var serviceRepository);
        Returns(serviceRepository, [NewService("Haircut", null, 1)], 1);

        var result = await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        result.Value.Items.Should().ContainSingle().Which.CategoryName.Should().BeNull();
    }

    [Fact]
    public async Task Handle_ComCategoriaQueNaoExisteMais_DevolveOServicoSemCategoria()
    {
        var handler = CreateHandler(out var serviceRepository);
        var service = NewService("Haircut", Guid.NewGuid(), 1);
        Returns(serviceRepository, [service], 1);
        _categoryRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Category>());

        var result = await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Single().CategoryName.Should().BeNull();
    }

    [Fact]
    public async Task Handle_ComEtiquetaQueNaoExisteMais_DevolveOServicoSemEla()
    {
        var handler = CreateHandler(out var serviceRepository);
        var vip = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var deletedTagId = Guid.NewGuid();
        var service = NewService("Haircut", null, 1, vip.Id, deletedTagId);
        Returns(serviceRepository, [service], 1);
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { vip });

        var result = await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Single().Tags.Select(tag => tag.Name).Should().Equal("VIP");
    }

    [Fact]
    public async Task Handle_ComCategoriaEEtiquetasRepetidas_BuscaCadaGrupoUmaVezEOrganizaPorServico()
    {
        var handler = CreateHandler(out var serviceRepository);
        var category = Category.Create(Guid.NewGuid(), "Hair").Value;
        var vip = Tag.Create(Guid.NewGuid(), "VIP", TagColor.Create("#0d9488").Value, null).Value;
        var returning = Tag.Create(Guid.NewGuid(), "Returning", TagColor.Create("#ef4444").Value, null).Value;
        var first = NewService("Haircut", category.Id, 1, vip.Id, returning.Id);
        var second = NewService("Coloring", category.Id, 2, vip.Id);
        var third = NewService("Walk-in", null, 3);
        Returns(serviceRepository, [first, second, third], 3);
        _categoryRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Category> { category });
        _tagRepository.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<Tag> { vip, returning });

        var result = await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        var items = result.Value.Items;
        items[0].CategoryName.Should().Be("Hair");
        items[0].Tags.Select(tag => tag.Name).Should().Equal("Returning", "VIP");
        items[1].CategoryName.Should().Be("Hair");
        items[1].Tags.Select(tag => tag.Name).Should().Equal("VIP");
        items[2].CategoryName.Should().BeNull();
        items[2].Tags.Should().BeEmpty();
        await _categoryRepository.Received(1).GetByIdsAsync(
            Arg.Is<IReadOnlyCollection<Guid>>(ids => ids.Count == 1),
            Arg.Any<CancellationToken>());
        await _tagRepository.Received(1).GetByIdsAsync(
            Arg.Is<IReadOnlyCollection<Guid>>(ids => ids.Count == 2),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithPageSizeSmallerThanTotal_ReturnsRequestedPageAndTotalCount()
    {
        var handler = CreateHandler(out var serviceRepository);
        Returns(serviceRepository, [NewService("Haircut", null, 1), NewService("Manicure", null, 2)], 3);

        var result = await handler.Handle(new ListServicesQuery { Page = 1, PageSize = 2 }, CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Should().HaveCount(2);
        result.Value.TotalCount.Should().Be(3);
        result.Value.Page.Should().Be(1);
        result.Value.PageSize.Should().Be(2);
    }

    [Fact]
    public async Task Handle_WithAPagePastTheLast_ReturnsAnEmptyPageAndTheTotal()
    {
        var handler = CreateHandler(out var serviceRepository);
        Returns(serviceRepository, [], 3);

        var result = await handler.Handle(new ListServicesQuery { Page = 9, PageSize = 20 }, CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Should().BeEmpty();
        result.Value.TotalCount.Should().Be(3);
        result.Value.Page.Should().Be(9);
    }

    [Fact]
    public async Task Handle_ComTodosOsFiltros_EncaminhaBuscaCodigoCategoriaEtiquetaESituacaoAoRepositorio()
    {
        var handler = CreateHandler(out var serviceRepository);
        var categoryId = Guid.NewGuid();
        var tagId = Guid.NewGuid();
        var search = SearchText.Create("  123 ").Value;

        var result = await handler.Handle(
            new ListServicesQuery(Search: search, CategoryId: categoryId, TagId: tagId, Status: StatusFilter.Inactive, Code: 123) { Page = 2, PageSize = 5 },
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        await serviceRepository.Received(1).ListAsync(
            Arg.Is(new ServiceListFilter(2, 5, "123", categoryId, tagId, 123, Status.Inactive)),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_SemParametros_PedePrimeiraPaginaSomenteDeAtivos()
    {
        var handler = CreateHandler(out var serviceRepository);

        await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        await serviceRepository.Received(1).ListAsync(
            Arg.Is(new ServiceListFilter(1, 20, null, null, null, null, Status.Active)),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_OnlyReads()
    {
        var handler = CreateHandler(out var serviceRepository);

        await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        await serviceRepository.DidNotReceive().UpdateAsync(Arg.Any<Service>(), Arg.Any<CancellationToken>());
        serviceRepository.DidNotReceive().Add(Arg.Any<Service>());
        serviceRepository.DidNotReceive().Remove(Arg.Any<Service>());
    }
}
