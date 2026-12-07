using ServicesService.Application.Common.Filtering;
using ServicesService.Application.Clients;
using ServicesService.Application.Clients.ListClients;

namespace ServicesService.Tests.Clients.ListClients;

public class ListClientsQueryTests
{
    private static SearchText SearchTextOf(string raw)
    {
        return SearchText.Create(raw).Value;
    }

    private static ClientListFilter FilterOf(string raw)
    {
        return new ListClientsQuery(Search: SearchTextOf(raw)).ToFilter();
    }

    [Theory]
    [InlineData(StatusFilter.Active, Status.Active)]
    [InlineData(StatusFilter.Inactive, Status.Inactive)]
    public void ToFilter_ConverteOFiltroParaOStatusDaEntidade(StatusFilter status, Status expected)
    {
        new ListClientsQuery(Status: status).ToFilter().Status.Should().Be(expected);
    }

    [Theory]
    [InlineData(StatusFilter.All)]
    [InlineData(null)]
    public void ToFilter_WithTheAllFilterOrNoStatus_HasNoStatusRestriction(StatusFilter? status)
    {
        new ListClientsQuery(Status: status).ToFilter().Status.Should().BeNull();
    }

    [Fact]
    public void ToFilter_OfTheDefaultQuery_AsksForTheFirstPageOfEveryoneWithoutSearch()
    {
        var filter = new ListClientsQuery().ToFilter();

        filter.Should().Be(new ClientListFilter(1, 20, null, null, null));
    }

    [Fact]
    public void ToFilter_CarriesThePageTheSizeTheSearchAndTheCpfDigitsOfTheQuery()
    {
        var query = new ListClientsQuery(Search: SearchTextOf("  529.982.247-25 "), Status: StatusFilter.Inactive)
        {
            Page = 3,
            PageSize = 50,
        };

        var filter = query.ToFilter();

        filter.Should().Be(new ClientListFilter(3, 50, "529.982.247-25", "52998224725", Status.Inactive));
        filter.Page.Should().Be(3);
        filter.PageSize.Should().Be(50);
    }

    [Fact]
    public void ToFilter_WithAPageNoRepositoryCouldServe_Throws()
    {
        var act = () => new ListClientsQuery { Page = 0 }.ToFilter();

        act.Should().Throw<ArgumentOutOfRangeException>();
    }

    [Fact]
    public void ToFilter_WithoutSearch_HasNoTextAndNoCpf()
    {
        var filter = new ListClientsQuery().ToFilter();

        filter.Text.Should().BeNull();
        filter.CpfDigits.Should().BeNull();
        filter.PhoneDigits.Should().BeNull();
    }

    [Theory]
    [InlineData("  Maria SILVA ", "maria silva")]
    [InlineData("MARIA@Example.COM", "maria@example.com")]
    [InlineData("josé", "josé")]
    [InlineData("50%_off", "50%_off")]
    public void ToFilter_KeepsTheNormalizedTextForTheNameAndTheEmail(string raw, string expected)
    {
        FilterOf(raw).Text.Should().Be(expected);
    }

    [Theory]
    [InlineData("529.982.247-25", "52998224725")]
    [InlineData("52998224725", "52998224725")]
    [InlineData(" 529 982 247 25 ", "52998224725")]
    [InlineData("529.982.247-24", "52998224724")]
    [InlineData("12345678901", "12345678901")]
    [InlineData("456.789", "456789")]
    [InlineData("1.2-3", "123")]
    [InlineData("123", "123")]
    [InlineData("0", "0")]
    public void ToFilter_WithDigitsAndCpfMask_AlsoCarriesTheCpfDigitsWithoutTheMask(string raw, string expectedDigits)
    {
        FilterOf(raw).CpfDigits.Should().Be(expectedDigits);
    }

    [Theory]
    [InlineData("maria")]
    [InlineData("maria.silva@example.com")]
    [InlineData("ana-lima")]
    [InlineData("a1")]
    [InlineData("1a")]
    [InlineData("529.982.247-2x")]
    [InlineData("12/34")]
    [InlineData("12,5")]
    [InlineData(".")]
    [InlineData("-")]
    [InlineData("...---")]
    [InlineData(". - .")]
    [InlineData("529982247255")]
    [InlineData("529.982.247-255")]
    [InlineData("١٢٣")]
    [InlineData("１２３")]
    public void ToFilter_WithAnythingThatIsNotACpfFragment_DoesNotCarryTheCpfButKeepsTheText(string raw)
    {
        var filter = FilterOf(raw);

        filter.CpfDigits.Should().BeNull();
        filter.Text.Should().Be(raw);
    }

    [Theory]
    [InlineData(" (11) 99999-0000 ", "11999990000")]
    [InlineData("11999990000", "11999990000")]
    [InlineData("+55 (11) 99999-0000", "5511999990000")]
    [InlineData("99999-0000", "999990000")]
    [InlineData("0000", "0000")]
    [InlineData("1", "1")]
    [InlineData("123456789012345", "123456789012345")]
    public void ToFilter_NormalizaTelefoneCompletoOuParcialSemInferirDigitos(string raw, string expected)
    {
        FilterOf(raw).PhoneDigits.Should().Be(expected);
    }

    [Theory]
    [InlineData("ana123")]
    [InlineData("123ana")]
    [InlineData("ana123@example.com")]
    [InlineData("529.982.247-25")]
    [InlineData("12/34")]
    [InlineData("12,34")]
    [InlineData("12%34")]
    [InlineData("12_34")]
    [InlineData("11+999990000")]
    [InlineData("++5511999990000")]
    [InlineData("1234567890123456")]
    [InlineData("١٢٣")]
    [InlineData("１２３")]
    [InlineData("+()-")]
    public void ToFilter_NaoExtraiTelefoneDeTextoOuDeMascaraSemDigitos(string raw)
    {
        var filter = FilterOf(raw);

        filter.PhoneDigits.Should().BeNull();
        filter.Text.Should().Be(raw);
    }

    [Fact]
    public void ToFilter_CombinaTelefoneEtiquetaAniversarioESituacaoComPaginacao()
    {
        var tagId = Guid.NewGuid();
        var query = new ListClientsQuery(SearchTextOf("(11) 99999-0000"), StatusFilter.Active, tagId, 2)
        {
            Page = 3,
            PageSize = 10,
        };

        query.ToFilter().Should().Be(new ClientListFilter(
            3, 10, "(11) 99999-0000", null, Status.Active, "11999990000", tagId, 2));
    }

    [Fact]
    public void ToFilter_BuscaNumericaPreservaCpfEAcrescentaTelefone()
    {
        var filter = FilterOf("52998224725");

        filter.CpfDigits.Should().Be("52998224725");
        filter.PhoneDigits.Should().Be("52998224725");
    }

    [Fact]
    public void ToFilter_ComIds_LevaOsIdentificadoresSemAlterarASituacaoPadrao()
    {
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();

        var filter = new ListClientsQuery(Ids: [first, second]).ToFilter();

        filter.Ids.Should().Equal(first, second);
        filter.Status.Should().BeNull();
    }
}
