using Admin.SharedKernel;
using ServicesService.Application.Services;

namespace ServicesService.Tests.Services;

public class ServiceListFilterTests
{
    [Fact]
    public void ThePageIsKeptAndItsOffsetIsExposed()
    {
        var filter = new ServiceListFilter(3, 50, null, null, null, null, Status.Active);

        filter.Page.Should().Be(3);
        filter.PageSize.Should().Be(50);
        filter.Offset.Should().Be(100);
        filter.Should().BeAssignableTo<PageRequest>();
    }

    [Theory]
    [InlineData(0, 20)]
    [InlineData(1, 0)]
    [InlineData(21_474_838, 100)]
    public void APageNoRepositoryCouldServe_Throws(int page, int pageSize)
    {
        var act = () => new ServiceListFilter(page, pageSize, null, null, null, null, Status.Active);

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void Filtro_PreservaTextoCategoriaEtiquetaCodigoESituacao()
    {
        var categoryId = Guid.NewGuid();
        var tagId = Guid.NewGuid();

        var filter = new ServiceListFilter(1, 20, "  Cut ", categoryId, tagId, 123, Status.Inactive);

        filter.Text.Should().Be("  Cut ");
        filter.CategoryId.Should().Be(categoryId);
        filter.TagId.Should().Be(tagId);
        filter.ExactCode.Should().Be(123);
        filter.Status.Should().Be(Status.Inactive);
    }

    [Fact]
    public void TwoFiltersWithTheSameValues_AreEqual()
    {
        var categoryId = Guid.NewGuid();
        var filter = new ServiceListFilter(2, 20, "cut", categoryId, null, null, Status.Active);

        filter.Should().Be(new ServiceListFilter(2, 20, "cut", categoryId, null, null, Status.Active));
        filter.Should().NotBe(new ServiceListFilter(3, 20, "cut", categoryId, null, null, Status.Active));
        filter.Should().NotBe(new ServiceListFilter(2, 20, "cuts", categoryId, null, null, Status.Active));
        filter.Should().NotBe(new ServiceListFilter(2, 20, "cut", null, null, null, Status.Active));
    }
}
