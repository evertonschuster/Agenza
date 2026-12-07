using ServicesService.Application.Common.Filtering;
using ServicesService.Application.Services;
using ServicesService.Application.Services.ListServices;

namespace ServicesService.Tests.Services.ListServices;

public class ListServicesQueryTests
{
    private static SearchText SearchTextOf(string raw)
    {
        return SearchText.Create(raw).Value;
    }

    [Fact]
    public void ToFilter_SemParametros_PedePrimeiraPaginaSomenteDeAtivos()
    {
        new ListServicesQuery().ToFilter().Should().Be(new ServiceListFilter(1, 20, null, null, null, null, Status.Active));
    }

    [Fact]
    public void ToFilter_ComTodosOsFiltros_PreservaPaginaTextoCategoriaEtiquetaCodigoESituacao()
    {
        var categoryId = Guid.NewGuid();
        var tagId = Guid.NewGuid();
        var query = new ListServicesQuery(Search: SearchTextOf("  00123 "), CategoryId: categoryId, TagId: tagId, Status: StatusFilter.Inactive, Code: 123)
        {
            Page = 2,
            PageSize = 5,
        };

        query.ToFilter().Should().Be(new ServiceListFilter(2, 5, "00123", categoryId, tagId, 123, Status.Inactive));
    }

    [Theory]
    [InlineData(null, Status.Active)]
    [InlineData(StatusFilter.Active, Status.Active)]
    [InlineData(StatusFilter.Inactive, Status.Inactive)]
    [InlineData(StatusFilter.All, null)]
    public void ToFilter_ComSituacao_MapeiaParaARestricaoDoDominio(StatusFilter? input, Status? expected)
    {
        new ListServicesQuery(Status: input).ToFilter().Status.Should().Be(expected);
    }

    [Theory]
    [InlineData(null)]
    [InlineData(1)]
    [InlineData(int.MaxValue)]
    public void ToFilter_ComCodigoOpcionalEPesquisaAusente_PreservaCodigoSemCriarTexto(int? code)
    {
        var filter = new ListServicesQuery(Code: code).ToFilter();

        filter.Code.Should().Be(code);
        filter.Text.Should().BeNull();
        filter.Status.Should().Be(Status.Active);
    }

    [Theory]
    [InlineData("123")]
    [InlineData("456")]
    [InlineData("consulta")]
    public void ToFilter_ComCodigoEPesquisa_PriorizaCodigoExplicito(string text)
    {
        var filter = new ListServicesQuery(Search: SearchTextOf(text), Code: 123).ToFilter();

        filter.Code.Should().Be(123);
        filter.Text.Should().Be(text);
    }

    [Theory]
    [InlineData("1", 1)]
    [InlineData("  123 ", 123)]
    [InlineData("00123", 123)]
    [InlineData("2147483647", int.MaxValue)]
    public void ToFilter_ComInteiroPositivo_ExtraiCodigoExatoEPreservaTexto(string raw, int expected)
    {
        var filter = new ListServicesQuery(Search: SearchTextOf(raw)).ToFilter();

        filter.Code.Should().Be(expected);
        filter.Text.Should().Be(raw.Trim());
    }

    [Theory]
    [InlineData("massagem")]
    [InlineData("#123")]
    [InlineData("12a")]
    [InlineData("-123")]
    [InlineData("+123")]
    [InlineData("0")]
    [InlineData("000")]
    [InlineData("1.23")]
    [InlineData("1,23")]
    [InlineData("1 23")]
    [InlineData("2147483648")]
    [InlineData("１２３")]
    public void ToFilter_SemCodigoPositivoValido_PreservaSomenteBuscaPorNome(string raw)
    {
        var filter = new ListServicesQuery(Search: SearchTextOf(raw)).ToFilter();

        filter.Code.Should().BeNull();
        filter.Text.Should().Be(raw);
    }

    [Fact]
    public void ToFilter_ComBuscaNumericaNoLimiteDeTexto_NaoFalhaPorOverflow()
    {
        var raw = new string('9', SearchText.MaxLength);
        var filter = new ListServicesQuery(Search: SearchTextOf(raw)).ToFilter();

        filter.Code.Should().BeNull();
        filter.Text.Should().Be(raw);
    }

    [Theory]
    [InlineData("  Hair CUT ", "hair cut")]
    [InlineData("100%", "100%")]
    [InlineData("a_b", "a_b")]
    public void ToFilter_KeepsTheNormalizedTextOfTheSearch(string raw, string expected)
    {
        new ListServicesQuery(Search: SearchTextOf(raw)).ToFilter().Text.Should().Be(expected);
    }

    [Fact]
    public void ToFilter_WithAPageNoRepositoryCouldServe_Throws()
    {
        var act = () => new ListServicesQuery { PageSize = 0 }.ToFilter();

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void ToFilter_ComIds_LevaOsIdentificadoresSemAlterarASituacaoPadrao()
    {
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();

        var filter = new ListServicesQuery(Ids: [first, second]).ToFilter();

        filter.Ids.Should().Equal(first, second);
        filter.Status.Should().Be(Status.Active);
    }
}
