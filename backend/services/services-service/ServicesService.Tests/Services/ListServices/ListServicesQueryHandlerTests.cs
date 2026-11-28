using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services;
using ServicesService.Application.Services.ListServices;

namespace ServicesService.Tests.Services.ListServices;

public class ListServicesQueryHandlerTests
{
    private static ListServicesQueryHandler CreateHandler(out IServiceRepository serviceRepository)
    {
        serviceRepository = Substitute.For<IServiceRepository>();
        Returns(serviceRepository, [], 0);
        return new ListServicesQueryHandler(serviceRepository);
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

    private static Service NewService(string name, Guid? categoryId, int code)
    {
        return Service.Create(Guid.NewGuid(), name, null, DurationRange.Create(15, 30, 60).Value, 45.50m, 10m, categoryId, code, ServiceModality.InPersonOnly).Value;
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
    public async Task Handle_WithACategorizedService_ReturnsTheCategoryName()
    {
        var handler = CreateHandler(out var serviceRepository);
        var category = Category.Create(Guid.NewGuid(), "Hair").Value!;
        var service = NewService("Haircut", category.Id, 1);
        service.WithCategory(category);
        Returns(serviceRepository, [service], 1);

        var result = await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        result.Value.Items.Should().ContainSingle().Which.CategoryName.Should().Be("Hair");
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
    public async Task Handle_PassesTheFiltersAndThePageToTheRepositoryAsOneFilter()
    {
        var handler = CreateHandler(out var serviceRepository);
        var categoryId = Guid.NewGuid();
        var tagId = Guid.NewGuid();
        var search = SearchText.Create("  Cut ").Value;

        var result = await handler.Handle(
            new ListServicesQuery(Search: search, CategoryId: categoryId, TagId: tagId) { Page = 2, PageSize = 5 },
            CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        await serviceRepository.Received(1).ListAsync(
            Arg.Is(new ServiceListFilter(2, 5, "cut", categoryId, tagId)),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WithoutFilters_AsksForTheFirstPageWithNoFilter()
    {
        var handler = CreateHandler(out var serviceRepository);

        await handler.Handle(new ListServicesQuery(), CancellationToken.None);

        await serviceRepository.Received(1).ListAsync(
            Arg.Is(new ServiceListFilter(1, 20, null, null, null)),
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
