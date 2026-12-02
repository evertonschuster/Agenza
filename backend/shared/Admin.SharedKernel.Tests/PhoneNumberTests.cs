namespace Admin.SharedKernel.Tests;

public class PhoneNumberTests
{
    private const string InvalidMessage =
        "Informe um telefone brasileiro com DDD, como (11) 91234-5678 ou +55 (11) 91234-5678.";

    [Theory]
    [InlineData("11999990000")]
    [InlineData("(11) 99999-0000")]
    [InlineData("+55 (11) 99999-0000")]
    [InlineData("11 9999-0000")]
    [InlineData("+55 11 99999 0000")]
    [InlineData("5511999990000")]
    [InlineData("5533334444")]
    [InlineData("555533334444")]
    [InlineData("+55 (11) 9 1234-5678")]
    public void Aceita_telefone_brasileiro_com_ddd_e_preserva_a_formatacao(string raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsSuccess.Should().BeTrue();
        result.Value.Value.Should().Be(raw);
    }

    [Fact]
    public void Remove_espacos_das_extremidades()
    {
        PhoneNumber.Create("  (11) 99999-0000  ").Value.Value.Should().Be("(11) 99999-0000");
    }

    [Theory]
    [InlineData("21")]
    [InlineData("24")]
    [InlineData("28")]
    [InlineData("38")]
    [InlineData("49")]
    [InlineData("53")]
    [InlineData("69")]
    [InlineData("79")]
    [InlineData("89")]
    [InlineData("99")]
    public void Aceita_ddds_de_diferentes_regioes(string areaCode)
    {
        PhoneNumber.Create(areaCode + "912345678").IsSuccess.Should().BeTrue();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("123")]
    [InlineData("912345678")]
    [InlineData("33334444")]
    [InlineData("11111111111111111111")]
    [InlineData("123456789012345678901")]
    [InlineData("+55  (11) 9 1234-5678")]
    [InlineData("+1 212 555-1234")]
    [InlineData("+11 99999-0000")]
    [InlineData("11+999990000")]
    [InlineData("++55 11999990000")]
    [InlineData("(11) 99999-0000 ramal 12")]
    [InlineData("11.99999.0000")]
    [InlineData("11/99999")]
    [InlineData("telefone")]
    [InlineData("+-() ")]
    [InlineData("---")]
    public void Recusa_telefone_incompleto_estrangeiro_ou_com_formato_invalido(string? raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(InvalidMessage);
    }

    [Theory]
    [InlineData("00")]
    [InlineData("10")]
    [InlineData("20")]
    [InlineData("23")]
    [InlineData("25")]
    [InlineData("26")]
    [InlineData("29")]
    [InlineData("30")]
    [InlineData("36")]
    [InlineData("39")]
    [InlineData("40")]
    [InlineData("50")]
    [InlineData("52")]
    [InlineData("56")]
    [InlineData("60")]
    [InlineData("70")]
    [InlineData("72")]
    [InlineData("76")]
    [InlineData("78")]
    [InlineData("80")]
    [InlineData("90")]
    public void Recusa_ddd_inexistente(string areaCode)
    {
        PhoneNumber.Create(areaCode + "912345678").IsFailure.Should().BeTrue();
    }

    [Fact]
    public void Telefone_vazio_continua_opcional_no_contrato()
    {
        BlankIsAbsentOf<PhoneNumber>().Should().BeTrue();
    }

    private static bool BlankIsAbsentOf<T>()
        where T : class, IStringValueObject<T> => T.BlankIsAbsent;

    [Fact]
    public void Restaura_telefone_antigo_sem_impedir_a_leitura_do_cadastro()
    {
        PhoneNumber.Restore("123").Value.Should().Be("123");
    }
}
