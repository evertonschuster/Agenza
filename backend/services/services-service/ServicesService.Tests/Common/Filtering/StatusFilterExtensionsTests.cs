using ServicesService.Application.Common.Filtering;

namespace ServicesService.Tests.Common.Filtering;

public class StatusFilterExtensionsTests
{
    [Theory]
    [InlineData(null, Status.Active)]
    [InlineData(StatusFilter.Active, Status.Active)]
    [InlineData(StatusFilter.Inactive, Status.Inactive)]
    [InlineData(StatusFilter.All, null)]
    public void ToStatus_SemPadraoExplicito_UsaAtivoSomenteQuandoFiltroEstaNulo(StatusFilter? filter, Status? expected)
    {
        filter.ToStatus().Should().Be(expected);
    }

    [Theory]
    [InlineData(StatusFilter.Active, Status.Active)]
    [InlineData(StatusFilter.Inactive, Status.Inactive)]
    [InlineData(StatusFilter.All, null)]
    public void ToStatus_ComFiltroDefinido_ConverteParaSituacaoOuAusenciaDeRestricao(StatusFilter filter, Status? expected)
    {
        filter.ToStatus().Should().Be(expected);
    }

    [Theory]
    [InlineData(StatusFilter.Active, Status.Active)]
    [InlineData(StatusFilter.Inactive, Status.Inactive)]
    [InlineData(StatusFilter.All, null)]
    public void ToStatus_ComFiltroNulo_UsaOPadraoInformado(StatusFilter defaultFilter, Status? expected)
    {
        StatusFilter? filter = null;

        filter.ToStatus(defaultFilter).Should().Be(expected);
    }

    [Theory]
    [InlineData(StatusFilter.Active, StatusFilter.Active, Status.Active)]
    [InlineData(StatusFilter.Active, StatusFilter.Inactive, Status.Active)]
    [InlineData(StatusFilter.Active, StatusFilter.All, Status.Active)]
    [InlineData(StatusFilter.Inactive, StatusFilter.Active, Status.Inactive)]
    [InlineData(StatusFilter.Inactive, StatusFilter.Inactive, Status.Inactive)]
    [InlineData(StatusFilter.Inactive, StatusFilter.All, Status.Inactive)]
    [InlineData(StatusFilter.All, StatusFilter.Active, null)]
    [InlineData(StatusFilter.All, StatusFilter.Inactive, null)]
    [InlineData(StatusFilter.All, StatusFilter.All, null)]
    public void ToStatus_ComFiltroAnulavelPreenchido_PreservaAEscolhaMesmoComOutroPadrao(
        StatusFilter value,
        StatusFilter defaultFilter,
        Status? expected)
    {
        StatusFilter? filter = value;

        filter.ToStatus(defaultFilter).Should().Be(expected);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(0)]
    [InlineData(4)]
    public void ToStatus_ComValorForaDoEnum_NaoConverteSilenciosamenteParaAtivo(int value)
    {
        var act = () => ((StatusFilter)value).ToStatus();

        act.Should().Throw<ArgumentOutOfRangeException>().Which.ParamName.Should().Be("filter");
    }
}
