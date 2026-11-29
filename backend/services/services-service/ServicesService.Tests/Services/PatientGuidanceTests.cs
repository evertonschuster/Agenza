namespace ServicesService.Tests.Services;

public class PatientGuidanceTests
{
    [Fact]
    public void Create_SemArgumentos_NaoTemOrientacoes()
    {
        var result = PatientGuidance.Create();

        result.IsSuccess.Should().BeTrue();
        result.Value.Should().Be(PatientGuidance.None);
        result.Value.Before.Should().BeNull();
        result.Value.After.Should().BeNull();
    }

    [Fact]
    public void Create_ComAntesEDepois_GuardaCadaParteComTrim()
    {
        var result = PatientGuidance.Create("  Venha em jejum de 8 horas.  ", " Evite sol por 48 horas. ");

        result.IsSuccess.Should().BeTrue();
        result.Value.Before.Should().Be("Venha em jejum de 8 horas.");
        result.Value.After.Should().Be("Evite sol por 48 horas.");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_ComPartesEmBranco_GuardaNulo(string blank)
    {
        PatientGuidance.Create(blank, blank).Value.Should().Be(PatientGuidance.None);
    }

    [Fact]
    public void Create_ComApenasUmaParte_DeixaAOutraNula()
    {
        var result = PatientGuidance.Create(before: "Jejum.");

        result.Value.Before.Should().Be("Jejum.");
        result.Value.After.Should().BeNull();
    }

    [Fact]
    public void Create_ComPartesNoLimite_Passa()
    {
        PatientGuidance.Create(new string('x', PatientGuidance.MaxLength), new string('y', PatientGuidance.MaxLength))
            .IsSuccess.Should().BeTrue();
    }

    [Fact]
    public void Create_ComAntesAcimaDoLimite_Falha()
    {
        PatientGuidance.Create(new string('x', PatientGuidance.MaxLength + 1), null).Error
            .Should().Be(PatientGuidance.BeforeTooLong);
    }

    [Fact]
    public void Create_ComDepoisAcimaDoLimite_Falha()
    {
        PatientGuidance.Create(null, new string('x', PatientGuidance.MaxLength + 1)).Error
            .Should().Be(PatientGuidance.AfterTooLong);
    }

    [Fact]
    public void Create_ComEspacosNasPontas_ContaSoOTextoAparado()
    {
        PatientGuidance.Create("  " + new string('x', PatientGuidance.MaxLength) + "  ", null).IsSuccess.Should().BeTrue();
    }
}
