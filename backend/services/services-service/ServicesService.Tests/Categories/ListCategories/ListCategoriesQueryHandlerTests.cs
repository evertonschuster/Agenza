using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Categories;
using ServicesService.Application.Categories.ListCategories;

namespace ServicesService.Tests.Categories.ListCategories;

public class ListCategoriesQueryHandlerTests
{
    private readonly ICategoryRepository _repository = Substitute.For<ICategoryRepository>();
    private readonly ListCategoriesQueryHandler _handler;

    public ListCategoriesQueryHandlerTests()
    {
        _handler = new ListCategoriesQueryHandler(_repository);
        Returns([], 0);
    }

    private void Returns(IReadOnlyList<Category> categories, int totalCount)
    {
        _repository.ListAsync(Arg.Any<CategoryListFilter>(), Arg.Any<CancellationToken>())
            .Returns(callInfo =>
            {
                var filter = callInfo.Arg<CategoryListFilter>();
                return new PagedResult<Category>(categories, totalCount, filter.Page, filter.PageSize);
            });
    }

    private static Category NewCategory(string name) => Category.Create(Guid.NewGuid(), name).Value;

    [Fact]
    public async Task Handle_ReturnsTheCategoriesInTheRepositoryOrder()
    {
        var first = NewCategory("Cabelo");
        var second = NewCategory("Unhas");
        Returns([first, second], 2);

        var result = await _handler.Handle(new ListCategoriesQuery(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Should().Equal(
            new CategoryResponse(first.Id, "Cabelo"),
            new CategoryResponse(second.Id, "Unhas"));
    }

    [Fact]
    public async Task Handle_WithoutParameters_RequestsTheDefaultPageOnce()
    {
        var expectedFilter = new CategoryListFilter(1, 20, null);

        var result = await _handler.Handle(new ListCategoriesQuery(), CancellationToken.None);

        result.Value.Items.Should().BeEmpty();
        result.Value.TotalCount.Should().Be(0);
        result.Value.Page.Should().Be(1);
        result.Value.PageSize.Should().Be(20);
        await _repository.Received(1).ListAsync(expectedFilter, CancellationToken.None);
    }

    [Fact]
    public async Task Handle_WithSearchAndPaging_PassesTheNormalizedFilterAndCancellation()
    {
        using var cancellation = new CancellationTokenSource();
        Returns([NewCategory("Cabelo")], 7);
        var search = SearchText.Create("  Cabelo  ").Value;
        var query = new ListCategoriesQuery(search) { Page = 2, PageSize = 3 };
        var expectedFilter = new CategoryListFilter(2, 3, "cabelo");

        var result = await _handler.Handle(query, cancellation.Token);

        result.Value.TotalCount.Should().Be(7);
        result.Value.Page.Should().Be(2);
        result.Value.PageSize.Should().Be(3);
        await _repository.Received(1).ListAsync(expectedFilter, cancellation.Token);
    }

    [Fact]
    public async Task Handle_KeepsTheMetadataReturnedByTheRepository()
    {
        var page = new PagedResult<Category>([NewCategory("Cabelo")], 12, 3, 4);
        _repository.ListAsync(Arg.Any<CategoryListFilter>(), Arg.Any<CancellationToken>()).Returns(page);

        var result = await _handler.Handle(new ListCategoriesQuery(), CancellationToken.None);

        result.Value.TotalCount.Should().Be(12);
        result.Value.Page.Should().Be(3);
        result.Value.PageSize.Should().Be(4);
    }

    [Fact]
    public async Task Handle_WithAPagePastTheLast_ReturnsAnEmptyPageAndTheRealTotal()
    {
        Returns([], 3);

        var result = await _handler.Handle(new ListCategoriesQuery { Page = 9 }, CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Items.Should().BeEmpty();
        result.Value.TotalCount.Should().Be(3);
        result.Value.Page.Should().Be(9);
        _repository.ReceivedCalls().Should().ContainSingle();
    }
}
