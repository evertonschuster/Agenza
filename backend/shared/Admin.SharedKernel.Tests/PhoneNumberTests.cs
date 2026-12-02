namespace Admin.SharedKernel.Tests;

public class PhoneNumberTests
{
    private const string InvalidMessage =
        "Informe um telefone com 8 a 15 dígitos, usando apenas espaços, +, parênteses e hífen na formatação.";

    [Theory]
    [InlineData("33334444")]
    [InlineData("912345678")]
    [InlineData("11999990000")]
    [InlineData("(11) 99999-0000")]
    [InlineData("+55 (11) 99999-0000")]
    [InlineData("+1 212 555-1234")]
    [InlineData("+44 20 7946 0958")]
    [InlineData("+351 912 345 678")]
    [InlineData("00912345678")]
    [InlineData("23912345678")]
    [InlineData("123456789012345")]
    [InlineData("+12 (345) 6789012345")]
    public void Aceita_telefone_com_8_a_15_digitos_sem_exigir_ddd_ou_pais(string raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsSuccess.Should().BeTrue();
        result.Value.Value.Should().Be(raw);
    }

    [Fact]
    public void Remove_espacos_externos_antes_de_aplicar_o_limite_de_caracteres()
    {
        const string phone = "+12 (345) 6789012345";
        phone.Length.Should().Be(PhoneNumber.MaxLength);

        PhoneNumber.Create($"  {phone}  ").Value.Value.Should().Be(phone);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("123")]
    [InlineData("1234567")]
    [InlineData("1234567890123456")]
    [InlineData("+12  (345) 6789012345")]
    [InlineData("11+999990000")]
    [InlineData("++55 11999990000")]
    [InlineData("(11) 99999-0000 ramal 12")]
    [InlineData("11.99999.0000")]
    [InlineData("11/99999")]
    [InlineData("telefone")]
    [InlineData("+-() ")]
    [InlineData("---")]
    public void Recusa_telefone_fora_dos_limites_ou_com_caracteres_invalidos(string? raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(InvalidMessage);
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
