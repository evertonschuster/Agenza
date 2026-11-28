namespace ServicesService.Tests;

public class ServiceStatusTests
{
    private static Service NewService() =>
        Service.Create(Guid.NewGuid(), 1, new ServiceData("Limpeza", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(120m, 10m).Value, null, ServiceModality.InPersonOnly)).Value;

    [Fact]
    public void Criar_ComecaDisponivelParaAgendamento()
    {
        NewService().Status.Should().Be(ServiceStatus.Active);
    }

    [Fact]
    public void Inactivate_ComServicoDisponivel_TornaIndisponivel()
    {
        var service = NewService();

        var result = service.Inactivate();

        result.IsSuccess.Should().BeTrue();
        service.Status.Should().Be(ServiceStatus.Inactive);
    }

    [Fact]
    public void Inactivate_ComServicoJaIndisponivel_RecusaComAlreadyInactive()
    {
        var service = NewService();
        service.Inactivate();

        var result = service.Inactivate();

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.AlreadyInactive);
        service.Status.Should().Be(ServiceStatus.Inactive);
    }

    [Fact]
    public void Reactivate_ComServicoIndisponivel_TornaDisponivelDeNovo()
    {
        var service = NewService();
        service.Inactivate();

        var result = service.Reactivate();

        result.IsSuccess.Should().BeTrue();
        service.Status.Should().Be(ServiceStatus.Active);
    }

    [Fact]
    public void Reactivate_ComServicoJaDisponivel_RecusaComAlreadyActive()
    {
        var service = NewService();

        var result = service.Reactivate();

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Service.AlreadyActive);
        service.Status.Should().Be(ServiceStatus.Active);
    }

    [Fact]
    public void Inactivate_MantemOsDadosDoServico()
    {
        var service = NewService();

        service.Inactivate();

        service.Name.Should().Be("Limpeza");
        service.Pricing.Price.Should().Be(120m);
        service.Duration.DefaultMinutes.Should().Be(30);
    }

    [Fact]
    public void Update_NaoAlteraASituacao()
    {
        var service = NewService();
        service.Inactivate();

        var result = service.Update(new ServiceData("Limpeza 2", null, ServiceDuration.Create(15, 30, 60).Value, ScheduleBuffer.None, ServicePricing.Create(130m, 10m).Value, null, ServiceModality.InPersonOnly, null, null));

        result.IsSuccess.Should().BeTrue();
        service.Status.Should().Be(ServiceStatus.Inactive);
    }
}
