using ServicesService.Application.Common.Filtering;
using ServicesService.Application.Clients.ListClients;

namespace ServicesService.Tests.Clients.ListClients;

public class ListClientsQueryValidatorTests
{
    private readonly ListClientsQueryValidator _validator = new();

    public static TheoryData<string, ListClientsQuery, string, string> EveryRule()
    {
        return new TheoryData<string, ListClientsQuery, string, string>
        {
            { "page below one", new ListClientsQuery { Page = 0 }, "Page", "Paging.PageInvalid" },
            { "negative page", new ListClientsQuery { Page = -3 }, "Page", "Paging.PageInvalid" },
            { "page whose offset overflows", new ListClientsQuery { Page = int.MaxValue }, "Page", "Paging.PageTooLarge" },
            { "page just past the offset limit", new ListClientsQuery { Page = 21_474_838, PageSize = 100 }, "Page", "Paging.PageTooLarge" },
            { "page size below one", new ListClientsQuery { PageSize = 0 }, "PageSize", "Paging.PageSizeInvalid" },
            { "page size above the maximum", new ListClientsQuery { PageSize = 101 }, "PageSize", "Paging.PageSizeInvalid" },
        };
    }

    [Theory]
    [MemberData(nameof(EveryRule))]
    public void Validate_WithAnInvalidRequest_RejectsItWithTheRulesCodeOnItsProperty(
        string caseName,
        ListClientsQuery query,
        string property,
        string code)
    {
        var result = _validator.Validate(query);

        var error = result.Errors.Should().ContainSingle(caseName).Subject;
        error.PropertyName.Should().Be(property);
        error.ErrorCode.Should().Be(code);
    }

    [Fact]
    public void Validate_WithTheDefaultQuery_Passes()
    {
        var result = _validator.Validate(new ListClientsQuery());

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_WithEveryLimitAtItsBoundary_Passes()
    {
        _validator.Validate(new ListClientsQuery { Page = 1, PageSize = 1 }).IsValid.Should().BeTrue();
        _validator.Validate(new ListClientsQuery { Page = 21_474_837, PageSize = 100 }).IsValid.Should().BeTrue();
        _validator.Validate(new ListClientsQuery { PageSize = 100 }).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(StatusFilter.Active)]
    [InlineData(StatusFilter.Inactive)]
    [InlineData(StatusFilter.All)]
    [InlineData(null)]
    public void Validate_WithAMemberOfTheEnumOrNoStatus_Passes(StatusFilter? status)
    {
        var result = _validator.Validate(new ListClientsQuery(Status: status));

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_WithAPageBelowOne_ReportsOnlyThePageRule()
    {
        var result = _validator.Validate(new ListClientsQuery { Page = 0, PageSize = 100 });

        result.Errors.Select(error => error.ErrorCode).Should().Equal("Paging.PageInvalid");
    }

    [Fact]
    public void Validate_WithSeveralInvalidMembers_ReportsEachOnItsOwnProperty()
    {
        var result = _validator.Validate(new ListClientsQuery { Page = 0, PageSize = 0 });

        result.Errors.Select(error => (error.PropertyName, error.ErrorCode)).Should().BeEquivalentTo(
        [
            ("Page", "Paging.PageInvalid"),
            ("PageSize", "Paging.PageSizeInvalid"),
        ]);
    }

    [Fact]
    public void Validate_MessagesAreWrittenInPortugueseAndNameTheField()
    {
        var result = _validator.Validate(new ListClientsQuery { Page = 0, PageSize = 0 });

        result.Errors.Select(error => error.ErrorMessage).Should().BeEquivalentTo(
        [
            "A página deve ser maior ou igual a 1.",
            "O tamanho da página deve ser entre 1 e 100.",
        ]);
    }

    [Theory]
    [InlineData(null)]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(12)]
    public void Validate_AceitaMesDeAniversarioValidoOuAusente(int? month)
    {
        _validator.Validate(new ListClientsQuery(BirthdayMonth: month)).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(0)]
    [InlineData(13)]
    [InlineData(int.MaxValue)]
    public void Validate_RejeitaMesDeAniversarioForaDoIntervalo(int month)
    {
        var result = _validator.Validate(new ListClientsQuery(BirthdayMonth: month));

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be("BirthdayMonth");
        error.ErrorCode.Should().Be("Client.BirthdayMonthInvalid");
        error.ErrorMessage.Should().Be("O mês de aniversário deve ser entre 1 e 12.");
    }

    [Fact]
    public void Validate_RejeitaMaisIdsQueOLimite()
    {
        var ids = Enumerable.Range(0, 101).Select(_ => Guid.NewGuid()).ToList();

        var result = _validator.Validate(new ListClientsQuery(Ids: ids));

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be("Ids");
        error.ErrorCode.Should().Be("Filter.IdsTooMany");
        error.ErrorMessage.Should().Be("Informe no máximo 100 identificadores.");
    }

    [Fact]
    public void Validate_ContaCadaIdRepetidoUmaSoVez()
    {
        var ids = Enumerable.Repeat(Guid.NewGuid(), 101).ToList();

        _validator.Validate(new ListClientsQuery(Ids: ids)).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_AceitaIdsNoLimite()
    {
        var ids = Enumerable.Range(0, 100).Select(_ => Guid.NewGuid()).ToList();

        _validator.Validate(new ListClientsQuery(Ids: ids)).IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_RetornaErrosDeAniversarioEPaginacaoJuntos()
    {
        var result = _validator.Validate(new ListClientsQuery(BirthdayMonth: 13) { Page = 0 });

        result.Errors.Select(error => (error.PropertyName, error.ErrorCode)).Should().BeEquivalentTo(
        [
            ("Page", "Paging.PageInvalid"),
            ("BirthdayMonth", "Client.BirthdayMonthInvalid"),
        ]);
    }
}
