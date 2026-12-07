using ServicesService.Application.Common.Filtering;
using ServicesService.Application.Services.ListServices;

namespace ServicesService.Tests.Services.ListServices;

public class ListServicesQueryValidatorTests
{
    private readonly ListServicesQueryValidator _validator = new();

    [Theory]
    [InlineData(null)]
    [InlineData(1)]
    [InlineData(int.MaxValue)]
    public void Validate_ComCodigoPositivoOuAusente_Aceita(int? code)
    {
        _validator.Validate(new ListServicesQuery(Code: code)).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(int.MinValue)]
    public void Validate_ComCodigoNaoPositivo_RecusaNoCampoCode(int code)
    {
        var result = _validator.Validate(new ListServicesQuery(Code: code));

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be("Code");
        error.ErrorCode.Should().Be("Service.CodeInvalid");
        error.ErrorMessage.Should().Be("O código deve ser um número inteiro positivo.");
    }

    [Theory]
    [InlineData(null)]
    [InlineData(StatusFilter.Active)]
    [InlineData(StatusFilter.Inactive)]
    [InlineData(StatusFilter.All)]
    public void Validate_ComSituacaoValidaOuAusente_Aceita(StatusFilter? status)
    {
        _validator.Validate(new ListServicesQuery(Status: status)).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(4)]
    public void Validate_ComSituacaoDesconhecida_RecusaNoCampoStatus(int status)
    {
        var result = _validator.Validate(new ListServicesQuery(Status: (StatusFilter)status));

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be("Status");
        error.ErrorCode.Should().Be("Service.StatusInvalid");
        error.ErrorMessage.Should().Be("A situação deve ser active, inactive ou all.");
    }

    public static TheoryData<string, ListServicesQuery, string, string> EveryRule()
    {
        return new TheoryData<string, ListServicesQuery, string, string>
        {
            { "page below one", new ListServicesQuery { Page = 0 }, "Page", "Paging.PageInvalid" },
            { "negative page", new ListServicesQuery { Page = -3 }, "Page", "Paging.PageInvalid" },
            { "page whose offset overflows", new ListServicesQuery { Page = int.MaxValue }, "Page", "Paging.PageTooLarge" },
            { "page just past the offset limit", new ListServicesQuery { Page = 21_474_838, PageSize = 100 }, "Page", "Paging.PageTooLarge" },
            { "page size below one", new ListServicesQuery { PageSize = 0 }, "PageSize", "Paging.PageSizeInvalid" },
            { "page size above the maximum", new ListServicesQuery { PageSize = 101 }, "PageSize", "Paging.PageSizeInvalid" },
        };
    }

    [Theory]
    [MemberData(nameof(EveryRule))]
    public void Validate_WithAnInvalidRequest_RejectsItWithTheRulesCodeOnItsProperty(
        string caseName,
        ListServicesQuery query,
        string property,
        string code)
    {
        var result = _validator.Validate(query);

        var error = result.Errors.Should().ContainSingle(caseName).Subject;
        error.PropertyName.Should().Be(property);
        error.ErrorCode.Should().Be(code);
    }

    [Fact]
    public void Validate_WithDefaultQuery_Passes()
    {
        var result = _validator.Validate(new ListServicesQuery());

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_WithEveryLimitAtItsBoundary_Passes()
    {
        _validator.Validate(new ListServicesQuery { Page = 1, PageSize = 1 }).IsValid.Should().BeTrue();
        _validator.Validate(new ListServicesQuery { PageSize = 100 }).IsValid.Should().BeTrue();
        _validator.Validate(new ListServicesQuery { Page = 21_474_837, PageSize = 100 }).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_WithAPageBelowOne_ReportsOnlyThePageRule()
    {
        var result = _validator.Validate(new ListServicesQuery { Page = 0, PageSize = 100 });

        result.Errors.Select(error => error.ErrorCode).Should().Equal("Paging.PageInvalid");
    }

    [Fact]
    public void Validate_RejeitaMaisIdsQueOLimite()
    {
        var ids = Enumerable.Range(0, 101).Select(_ => Guid.NewGuid()).ToList();

        var result = _validator.Validate(new ListServicesQuery(Ids: ids));

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be("Ids");
        error.ErrorCode.Should().Be("Filter.IdsTooMany");
        error.ErrorMessage.Should().Be("Informe no máximo 100 identificadores.");
    }

    [Fact]
    public void Validate_ContaCadaIdRepetidoUmaSoVez()
    {
        var ids = Enumerable.Repeat(Guid.NewGuid(), 101).ToList();

        _validator.Validate(new ListServicesQuery(Ids: ids)).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_AceitaIdsNoLimite()
    {
        var ids = Enumerable.Range(0, 100).Select(_ => Guid.NewGuid()).ToList();

        _validator.Validate(new ListServicesQuery(Ids: ids)).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_MessagesAreWrittenInPortugueseAndNameTheField()
    {
        var result = _validator.Validate(new ListServicesQuery { Page = 0, PageSize = 0 });

        result.Errors.Select(error => error.ErrorMessage).Should().BeEquivalentTo(
        [
            "A página deve ser maior ou igual a 1.",
            "O tamanho da página deve ser entre 1 e 100.",
        ]);
    }
}
