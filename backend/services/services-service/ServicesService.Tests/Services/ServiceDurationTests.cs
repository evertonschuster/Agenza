namespace ServicesService.Tests.Services;

public class ServiceDurationTests
{
    [Fact]
    public void Create_ComValoresValidos_GuardaCadaParte()
    {
        var result = ServiceDuration.Create(15, 30, 60);

        result.IsSuccess.Should().BeTrue();
        result.Value.MinMinutes.Should().Be(15);
        result.Value.DefaultMinutes.Should().Be(30);
        result.Value.MaxMinutes.Should().Be(60);
    }

    [Theory]
    [InlineData(1, 1, 1)]
    [InlineData(1, 720, 1440)]
    public void Create_NosLimites_Passa(int min, int standard, int max)
    {
        ServiceDuration.Create(min, standard, max).IsSuccess.Should().BeTrue();
    }

    [Theory]
    [InlineData(null, 30, 60)]
    [InlineData(15, null, 60)]
    [InlineData(15, 30, null)]
    public void Create_ComParteAusente_PedeAsTres(int? min, int? standard, int? max)
    {
        var result = ServiceDuration.Create(min, standard, max);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(ServiceDuration.AllRequired);
    }

    [Fact]
    public void Create_ComMinimoAbaixoDoLimite_Falha()
    {
        ServiceDuration.Create(0, 30, 60).Error.Should().Be(ServiceDuration.MinTooSmall);
    }

    [Fact]
    public void Create_ComMaximoAcimaDoLimite_Falha()
    {
        ServiceDuration.Create(15, 30, ServiceDuration.MaxAllowedMinutes + 1).Error.Should().Be(ServiceDuration.MaxTooLarge);
    }

    [Fact]
    public void Create_ComMinimoMaiorQueOMaximo_Falha()
    {
        ServiceDuration.Create(61, 30, 60).Error.Should().Be(ServiceDuration.MinAboveMax);
    }

    [Theory]
    [InlineData(5)]
    [InlineData(61)]
    public void Create_ComPadraoForaDoIntervalo_Falha(int standard)
    {
        ServiceDuration.Create(15, standard, 60).Error.Should().Be(ServiceDuration.DefaultOutOfRange);
    }
}
