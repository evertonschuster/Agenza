namespace ServicesService.Tests.Appointments;

public class BlockedWindowTests
{
    [Fact]
    public void Of_ComecaNoPreparoETerminaNoFimDoAtendimentoMaisIntervalo()
    {
        var window = BlockedWindow.Of(AppointmentTestData.Tomorrow, beforeMinutes: 10, defaultMinutes: 45, afterMinutes: 5);

        window.From.Should().Be(AppointmentTestData.Tomorrow.AddMinutes(-10));
        window.Until.Should().Be(AppointmentTestData.Tomorrow.AddMinutes(50));
    }

    [Fact]
    public void Of_SemPreparoNemIntervalo_CobreSoOAtendimento()
    {
        var window = BlockedWindow.Of(AppointmentTestData.Tomorrow, beforeMinutes: 0, defaultMinutes: 30, afterMinutes: 0);

        window.From.Should().Be(AppointmentTestData.Tomorrow);
        window.Until.Should().Be(AppointmentTestData.Tomorrow.AddMinutes(30));
    }
}
