namespace ServicesService.Tests.Appointments;

public class BookedBufferTests
{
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
