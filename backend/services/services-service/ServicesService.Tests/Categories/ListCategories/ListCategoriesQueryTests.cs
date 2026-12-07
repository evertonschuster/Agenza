using ServicesService.Application.Categories;
using ServicesService.Application.Categories.ListCategories;

namespace ServicesService.Tests.Categories.ListCategories;

public class ListCategoriesQueryTests
{
    [Fact]
    public void ToFilter_WithTheDefaultQuery_RequestsTheFirstPageWithoutSearch()
    {
        var filter = new ListCategoriesQuery().ToFilter();

        filter.Should().Be(new CategoryListFilter(1, 20, null));
    }

    [Theory]
    [InlineData("  Cabelo  ", "cabelo")]
    [InlineData("Estética", "estética")]
    [InlineData("50%_off", "50%_off")]
    public void ToFilter_WithSearchAndPaging_CarriesTheNormalizedTextAndPage(string raw, string expected)
    {
        var search = SearchText.Create(raw).Value;
        var query = new ListCategoriesQuery(search) { Page = 3, PageSize = 50 };

        var filter = query.ToFilter();

        filter.Should().Be(new CategoryListFilter(3, 50, expected));
    }

    [Fact]
    public void ToFilter_WithIds_CarriesThem()
    {
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();
        var query = new ListCategoriesQuery(Ids: [first, second]);

        var filter = query.ToFilter();

        filter.Ids.Should().Equal(first, second);
    }
}
