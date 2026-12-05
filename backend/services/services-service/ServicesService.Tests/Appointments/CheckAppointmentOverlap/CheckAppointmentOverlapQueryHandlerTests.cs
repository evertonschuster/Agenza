using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Appointments.CheckAppointmentOverlap;

namespace ServicesService.Tests.Appointments.CheckAppointmentOverlap;

public class CheckAppointmentOverlapQueryHandlerTests
{
    private readonly IAppointmentRepository _appointments = Substitute.For<IAppointmentRepository>();
    private readonly IClientRepository _clients = Substitute.For<IClientRepository>();
    private readonly IServiceRepository _services = Substitute.For<IServiceRepository>();
    private readonly Service _service = AppointmentTestData.NewService();

    public CheckAppointmentOverlapQueryHandlerTests()
    {
        _services.GetByIdAsync(_service.Id, Arg.Any<CancellationToken>()).Returns(_service);
        _appointments.ListOverlappingAsync(Arg.Any<DateTimeOffset>(), Arg.Any<DateTimeOffset>(), Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns([]);
        _clients.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([]);
        _services.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([]);
    }

    private CheckAppointmentOverlapQueryHandler Handler() => new(_appointments, _clients, _services);

    private CheckAppointmentOverlapQuery Query() => new(_service.Id, AppointmentTestData.Tomorrow);

    [Fact]
    public async Task Handle_SemOutroAgendamentoNoHorario_NaoAvisaDeNada()
    {
        var result = await Handler().Handle(Query(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Should().BeEmpty();
    }

    [Fact]
    public async Task Handle_ConsultaSoOTempoDoAtendimentoSemPreparoNemIntervalo()
    {
        await Handler().Handle(Query(), CancellationToken.None);

        await _appointments.Received(1).ListOverlappingAsync(AppointmentTestData.Tomorrow, AppointmentTestData.Tomorrow.AddMinutes(45), CheckAppointmentOverlapQueryHandler.MaxResults, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComAgendamentoQueSeSobrepoe_AvisaComClienteServicoEHorario()
    {
        var client = AppointmentTestData.NewClient();
        var other = AppointmentTestData.NewService();
        var existing = AppointmentTestData.NewAppointment(clientId: client.Id, serviceId: other.Id, startsAt: AppointmentTestData.Tomorrow.AddMinutes(20));
        _appointments.ListOverlappingAsync(Arg.Any<DateTimeOffset>(), Arg.Any<DateTimeOffset>(), Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns([existing]);
        _clients.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([client]);
        _services.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([other]);

        var result = await Handler().Handle(Query(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        var overlap = result.Value.Should().ContainSingle().Subject;
        overlap.Id.Should().Be(existing.Id);
        overlap.Client.FullName.Should().Be(client.FullName.Value);
        overlap.Service.Name.Should().Be(other.Name);
        overlap.StartsAt.Should().Be(existing.StartsAt);
        overlap.EndsAt.Should().Be(existing.EndsAt);
    }

    [Fact]
    public async Task Handle_BuscaOsNomesEmUmaLeituraSoPorConjunto()
    {
        var client = AppointmentTestData.NewClient();
        var service = AppointmentTestData.NewService();
        var first = AppointmentTestData.NewAppointment(client.Id, service.Id, AppointmentTestData.Tomorrow);
        var second = AppointmentTestData.NewAppointment(client.Id, service.Id, AppointmentTestData.Tomorrow.AddMinutes(10));
        _appointments.ListOverlappingAsync(Arg.Any<DateTimeOffset>(), Arg.Any<DateTimeOffset>(), Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns([first, second]);
        _clients.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([client]);
        _services.GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([service]);

        await Handler().Handle(Query(), CancellationToken.None);

        await _clients.Received(1).GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>());
        await _services.Received(1).GetByIdsAsync(Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComServicoDesconhecido_RetornaNaoEncontrado()
    {
        var result = await Handler().Handle(new CheckAppointmentOverlapQuery(Guid.NewGuid(), AppointmentTestData.Tomorrow), CancellationToken.None);

        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Service.NotFound");
    }
}
