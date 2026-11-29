namespace ServicesService.Tests.Services;

public class ScheduleBufferTests
{
    [Fact]
    public void Create_SemArgumentos_NaoReservaTempo()
    {
        var result = ScheduleBuffer.Create();

        result.IsSuccess.Should().BeTrue();
        result.Value.Should().Be(ScheduleBuffer.None);
        result.Value.BeforeMinutes.Should().Be(0);
        result.Value.AfterMinutes.Should().Be(0);
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(120, 120)]
    [InlineData(10, 5)]
    public void Create_NosLimites_GuardaCadaParte(int before, int after)
    {
        var result = ScheduleBuffer.Create(before, after);

        result.IsSuccess.Should().BeTrue();
        result.Value.BeforeMinutes.Should().Be(before);
        result.Value.AfterMinutes.Should().Be(after);
    }

    [Fact]
    public void Create_ComPartesNulas_UsaZero()
    {
        ScheduleBuffer.Create(null, null).Value.Should().Be(ScheduleBuffer.None);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(121)]
    public void Create_ComPreparoForaDoLimite_Falha(int before)
    {
        ScheduleBuffer.Create(before, 0).Error.Should().Be(ScheduleBuffer.BeforeInvalid);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(121)]
    public void Create_ComIntervaloForaDoLimite_Falha(int after)
    {
        ScheduleBuffer.Create(0, after).Error.Should().Be(ScheduleBuffer.AfterInvalid);
    }
}
