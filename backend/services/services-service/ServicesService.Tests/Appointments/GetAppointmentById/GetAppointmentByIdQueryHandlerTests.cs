using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Appointments.GetAppointmentById;

namespace ServicesService.Tests.Appointments.GetAppointmentById;

public class GetAppointmentByIdQueryHandlerTests
{
    private readonly IAppointmentRepository _appointments = Substitute.For<IAppointmentRepository>();
    private readonly IClientRepository _clients = Substitute.For<IClientRepository>();
    private readonly IServiceRepository _services = Substitute.For<IServiceRepository>();

    private GetAppointmentByIdQueryHandler Handler() => new(_appointments, _clients, _services);

    [Fact]
    public async Task Handle_ComAgendamentoExistente_DevolveOAgendamentoComClienteEServico()
    {
        var client = AppointmentTestData.NewClient();
        var service = AppointmentTestData.NewService();
        var appointment = AppointmentTestData.NewAppointment(client.Id, service.Id);
        _appointments.GetByIdAsync(appointment.Id, Arg.Any<CancellationToken>()).Returns(appointment);
        _clients.GetByIdAsync(client.Id, Arg.Any<CancellationToken>()).Returns(client);
        _services.GetByIdAsync(service.Id, Arg.Any<CancellationToken>()).Returns(service);

        var result = await Handler().Handle(new GetAppointmentByIdQuery(appointment.Id), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Id.Should().Be(appointment.Id);
        result.Value.Client.Id.Should().Be(client.Id);
        result.Value.Service.Id.Should().Be(service.Id);
    }

    [Fact]
    public async Task Handle_ComIdDesconhecido_RetornaNaoEncontrado()
    {
        var result = await Handler().Handle(new GetAppointmentByIdQuery(Guid.NewGuid()), CancellationToken.None);

        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Appointment.NotFound");
    }

    [Fact]
    public async Task Handle_ComClienteQueSumiu_RetornaNaoEncontradoDoCliente()
    {
        var appointment = AppointmentTestData.NewAppointment();
        _appointments.GetByIdAsync(appointment.Id, Arg.Any<CancellationToken>()).Returns(appointment);

        var result = await Handler().Handle(new GetAppointmentByIdQuery(appointment.Id), CancellationToken.None);

        result.Error.Code.Should().Be("Client.NotFound");
    }

    [Fact]
    public async Task Handle_ComServicoQueSumiu_RetornaNaoEncontradoDoServico()
    {
        var client = AppointmentTestData.NewClient();
        var appointment = AppointmentTestData.NewAppointment(client.Id);
        _appointments.GetByIdAsync(appointment.Id, Arg.Any<CancellationToken>()).Returns(appointment);
        _clients.GetByIdAsync(client.Id, Arg.Any<CancellationToken>()).Returns(client);

        var result = await Handler().Handle(new GetAppointmentByIdQuery(appointment.Id), CancellationToken.None);

        result.Error.Code.Should().Be("Service.NotFound");
    }

    [Fact]
    public async Task Validate_SemId_Recusa()
    {
        var result = await new GetAppointmentByIdQueryValidator().ValidateAsync(
            new GetAppointmentByIdQuery(Guid.Empty),
            TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == "Appointment.IdRequired");
    }
}
