namespace ServicesService.Tests.Services;

public class BufferTimeTests
{
    [Fact]
    public void Create_SemArgumentos_NaoReservaTempo()
    {
        var result = BufferTime.Create();

        result.IsSuccess.Should().BeTrue();
        result.Value.Should().Be(BufferTime.None);
        result.Value.BeforeMinutes.Should().Be(0);
        result.Value.AfterMinutes.Should().Be(0);
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(120, 120)]
    [InlineData(10, 5)]
    public void Create_NosLimites_GuardaCadaParte(int before, int after)
    {
        var result = BufferTime.Create(before, after);

        result.IsSuccess.Should().BeTrue();
        result.Value.BeforeMinutes.Should().Be(before);
        result.Value.AfterMinutes.Should().Be(after);
    }

    [Fact]
    public void Create_ComPartesNulas_UsaZero()
    {
        BufferTime.Create(null, null).Value.Should().Be(BufferTime.None);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(121)]
    public void Create_ComPreparoForaDoLimite_Falha(int before)
    {
        BufferTime.Create(before, 0).Error.Should().Be(BufferTime.BeforeInvalid);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(121)]
    public void Create_ComIntervaloForaDoLimite_Falha(int after)
    {
        BufferTime.Create(0, after).Error.Should().Be(BufferTime.AfterInvalid);
    }
}
