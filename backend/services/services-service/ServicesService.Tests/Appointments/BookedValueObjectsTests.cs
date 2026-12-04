namespace ServicesService.Tests.Appointments;

public class BookedValueObjectsTests
{
    [Fact]
    public void BookedDuration_SemAlgumaDasTresDuracoes_Recusa()
    {
        BookedDuration.Create(30, null, 60).IsFailure.Should().BeTrue();
    }

    [Theory]
    [InlineData(0, 10, 20)]
    [InlineData(30, 20, 60)]
    [InlineData(30, 70, 60)]
    public void BookedDuration_ForaDeOrdem_Recusa(int min, int standard, int max)
    {
        var result = BookedDuration.Create(min, standard, max);

        result.IsFailure.Should().BeTrue();
    }

    [Fact]
    public void BookedBuffer_SemValores_AssumeZero()
    {
        var buffer = BookedBuffer.Create(null, null).Value;

        buffer.BeforeMinutes.Should().Be(0);
        buffer.AfterMinutes.Should().Be(0);
    }

    [Theory]
    [InlineData(-1, 0)]
    [InlineData(0, -1)]
    public void BookedBuffer_ComValorNegativo_Recusa(int before, int after)
    {
        BookedBuffer.Create(before, after).IsFailure.Should().BeTrue();
    }
}
