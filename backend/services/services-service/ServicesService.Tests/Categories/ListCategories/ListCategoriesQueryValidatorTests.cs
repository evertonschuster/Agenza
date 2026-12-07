using ServicesService.Application.Categories.ListCategories;

namespace ServicesService.Tests.Categories.ListCategories;

public class ListCategoriesQueryValidatorTests
{
    private readonly ListCategoriesQueryValidator _validator = new();

    [Theory]
    [InlineData(0, 20, "Page", "Paging.PageInvalid")]
    [InlineData(int.MinValue, 20, "Page", "Paging.PageInvalid")]
    [InlineData(int.MaxValue, 20, "Page", "Paging.PageTooLarge")]
    [InlineData(21_474_838, 100, "Page", "Paging.PageTooLarge")]
    [InlineData(1, 0, "PageSize", "Paging.PageSizeInvalid")]
    [InlineData(1, 101, "PageSize", "Paging.PageSizeInvalid")]
    public void Validate_WithAnInvalidRequest_ReportsTheCodeOnItsProperty(
        int page, int pageSize, string property, string code)
    {
        var result = _validator.Validate(new ListCategoriesQuery { Page = page, PageSize = pageSize });

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be(property);
        error.ErrorCode.Should().Be(code);
    }

    [Theory]
    [InlineData(1, 20)]
    [InlineData(1, 100)]
    [InlineData(21_474_837, 100)]
    [InlineData(int.MaxValue, 1)]
    public void Validate_WithValidPaging_Passes(int page, int pageSize)
    {
        _validator.Validate(new ListCategoriesQuery { Page = page, PageSize = pageSize }).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_WithMoreIdsThanTheLimit_ReportsTheCodeOnIds()
    {
        var ids = Enumerable.Range(0, 101).Select(_ => Guid.NewGuid()).ToList();

        var result = _validator.Validate(new ListCategoriesQuery(Ids: ids));

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be("Ids");
        error.ErrorCode.Should().Be("Filter.IdsTooMany");
        error.ErrorMessage.Should().Be("Informe no máximo 100 identificadores.");
    }

    [Fact]
    public void Validate_WithRepeatedIdsBeyondTheLimit_CountsEachIdOnce()
    {
        var id = Guid.NewGuid();
        var ids = Enumerable.Repeat(id, 101).ToList();

        _validator.Validate(new ListCategoriesQuery(Ids: ids)).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_WithTheLimitOfIds_Passes()
    {
        var ids = Enumerable.Range(0, 100).Select(_ => Guid.NewGuid()).ToList();

        _validator.Validate(new ListCategoriesQuery(Ids: ids)).IsValid.Should().BeTrue();
    }
}
