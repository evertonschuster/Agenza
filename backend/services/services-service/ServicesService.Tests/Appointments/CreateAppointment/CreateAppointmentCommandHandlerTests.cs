using Admin.SharedKernel;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Appointments.CreateAppointment;
using ServicesService.Tests.Clients;

namespace ServicesService.Tests.Appointments.CreateAppointment;

public class CreateAppointmentCommandHandlerTests
{
    private readonly IAppointmentRepository _appointments = Substitute.For<IAppointmentRepository>();
    private readonly IClientRepository _clients = Substitute.For<IClientRepository>();
    private readonly IServiceRepository _services = Substitute.For<IServiceRepository>();
    private readonly ICodeGenerator _codes = Substitute.For<ICodeGenerator>();
    private readonly IUnitOfWork _unitOfWork = Substitute.For<IUnitOfWork>();
    private readonly Client _client = AppointmentTestData.NewClient();
    private readonly Service _service = AppointmentTestData.NewService();

    public CreateAppointmentCommandHandlerTests()
    {
        _clients.GetByIdAsync(_client.Id, Arg.Any<CancellationToken>()).Returns(_client);
        _services.GetByIdAsync(_service.Id, Arg.Any<CancellationToken>()).Returns(_service);
        _codes.GetNextCodeAsync<Appointment>(Arg.Any<CancellationToken>()).Returns(7);
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>()).Returns(PersistenceResult.Success(1));
    }

    private CreateAppointmentCommandHandler Handler() =>
        new(_appointments, _clients, _services, _codes, _unitOfWork, new FixedTimeProvider(AppointmentTestData.Now));

    private CreateAppointmentCommand Command(
        AppointmentModality? modality = null,
        DateTimeOffset? startsAt = null,
        AdministrativeNotes? notes = null) =>
        new(_client.Id, _service.Id, startsAt ?? AppointmentTestData.Tomorrow, modality, notes);

    [Fact]
    public async Task Handle_ComClienteServicoDiaEHora_MarcaOAgendamentoComoAgendado()
    {
        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        var response = result.Value;
        response.Status.Should().Be(AppointmentStatus.Scheduled);
        response.Client.Id.Should().Be(_client.Id);
        response.Service.Id.Should().Be(_service.Id);
        response.StartsAt.Should().Be(AppointmentTestData.Tomorrow);
        _appointments.Received(1).Add(Arg.Is<Appointment>(appointment => appointment.ClientId == _client.Id));
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_UsaADuracaoPadraoDoServicoComoReferencia()
    {
        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.Value.EndsAt.Should().Be(AppointmentTestData.Tomorrow.AddMinutes(45));
    }

    [Fact]
    public async Task Handle_GuardaFimPreparoIntervaloPrecoEDescontoComoEstavamAoMarcar()
    {
        var result = await Handler().Handle(Command(), CancellationToken.None);

        var response = result.Value;
        response.EndsAt.Should().Be(AppointmentTestData.Tomorrow.AddMinutes(45));
        response.BeforeMinutes.Should().Be(10);
        response.AfterMinutes.Should().Be(5);
        response.Price.Should().Be(120.00m);
        response.MaxDiscountPercentage.Should().Be(15m);
    }

    [Fact]
    public async Task Handle_ComHorarioQueJaPassou_PermiteMarcar()
    {
        var result = await Handler().Handle(Command(startsAt: AppointmentTestData.Now.AddDays(-3)), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComOutroAgendamentoNoMesmoHorario_NaoBloqueiaAMarcacao()
    {
        _appointments.ListOverlappingAsync(Arg.Any<DateTimeOffset>(), Arg.Any<DateTimeOffset>(), Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns([AppointmentTestData.NewAppointment(startsAt: AppointmentTestData.Tomorrow)]);

        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        await _unitOfWork.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComServicoSoPresencial_FixaAModalidadePresencial()
    {
        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.Value.Modality.Should().Be(AppointmentModality.InPerson);
    }

    [Fact]
    public async Task Handle_ComServicoSoOnline_FixaAModalidadeOnline()
    {
        var online = AppointmentTestData.NewService(attendsInPerson: false, attendsOnline: true);
        _services.GetByIdAsync(online.Id, Arg.Any<CancellationToken>()).Returns(online);

        var result = await Handler().Handle(new CreateAppointmentCommand(_client.Id, online.Id, AppointmentTestData.Tomorrow), CancellationToken.None);

        result.Value.Modality.Should().Be(AppointmentModality.Online);
    }

    [Fact]
    public async Task Handle_ComServicoAmbosESemEscolha_ExigeAEscolhaEntrePresencialEOnline()
    {
        var both = AppointmentTestData.NewService(attendsInPerson: true, attendsOnline: true);
        _services.GetByIdAsync(both.Id, Arg.Any<CancellationToken>()).Returns(both);

        var result = await Handler().Handle(new CreateAppointmentCommand(_client.Id, both.Id, AppointmentTestData.Tomorrow), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Appointment.ModalityRequired");
        result.Error.FieldErrors.Should().ContainKey("Modality");
        _appointments.DidNotReceive().Add(Arg.Any<Appointment>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComServicoAmbosEEscolhaOnline_MarcaOnline()
    {
        var both = AppointmentTestData.NewService(attendsInPerson: true, attendsOnline: true);
        _services.GetByIdAsync(both.Id, Arg.Any<CancellationToken>()).Returns(both);

        var result = await Handler().Handle(new CreateAppointmentCommand(_client.Id, both.Id, AppointmentTestData.Tomorrow, AppointmentModality.Online), CancellationToken.None);

        result.Value.Modality.Should().Be(AppointmentModality.Online);
    }

    [Fact]
    public async Task Handle_ComModalidadeQueOServicoNaoAtende_RecusaENaoGrava()
    {
        var result = await Handler().Handle(Command(modality: AppointmentModality.Online), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Appointment.ModalityNotOffered");
        result.Error.FieldErrors.Should().ContainKey("Modality");
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComClienteInativo_RecusaENaoGrava()
    {
        _client.Inactivate();

        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Appointment.ClientInactive");
        result.Error.FieldErrors.Should().ContainKey("ClientId");
        _appointments.DidNotReceive().Add(Arg.Any<Appointment>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComServicoInativo_RecusaENaoGrava()
    {
        _service.Inactivate();

        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Appointment.ServiceInactive");
        result.Error.FieldErrors.Should().ContainKey("ServiceId");
        _appointments.DidNotReceive().Add(Arg.Any<Appointment>());
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComClienteDesconhecido_RetornaNaoEncontrado()
    {
        var result = await Handler().Handle(new CreateAppointmentCommand(Guid.NewGuid(), _service.Id, AppointmentTestData.Tomorrow), CancellationToken.None);

        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Client.NotFound");
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_ComServicoDesconhecido_RetornaNaoEncontrado()
    {
        var result = await Handler().Handle(new CreateAppointmentCommand(_client.Id, Guid.NewGuid(), AppointmentTestData.Tomorrow), CancellationToken.None);

        result.Error.Type.Should().Be(ErrorType.NotFound);
        result.Error.Code.Should().Be("Service.NotFound");
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_DevolveOCodigoSequencialPedidoAoGerador()
    {
        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.Value.Code.Should().Be(7);
        _appointments.Received(1).Add(Arg.Is<Appointment>(appointment => appointment.Code == 7));
    }

    [Fact]
    public async Task Handle_ComClienteInativo_NaoPedeCodigo()
    {
        _client.Inactivate();

        await Handler().Handle(Command(), CancellationToken.None);

        await _codes.DidNotReceive().GetNextCodeAsync<Appointment>(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_QuandoODominioRecusa_DesfazATransacaoDoCodigo()
    {
        await Handler().Handle(Command(startsAt: AppointmentTestData.Now.AddYears(6)), CancellationToken.None);

        await _unitOfWork.Received(1).RollbackAsync(Arg.Any<CancellationToken>());
    }
    [Fact]
    public async Task Handle_ComHorarioAMaisDeCincoAnos_RecusaENaoGrava()
    {
        var result = await Handler().Handle(Command(startsAt: AppointmentTestData.Now.AddYears(6)), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Validation);
        result.Error.Code.Should().Be(Appointment.StartsAtOutOfRange.Code);
        await _unitOfWork.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_QuandoAGravacaoFalha_RetornaUmConflitoGenerico()
    {
        _unitOfWork.SaveChangesAsync(Arg.Any<CancellationToken>())
            .Returns(PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, "any_constraint")));

        var result = await Handler().Handle(Command(), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        result.Error.Code.Should().Be("Appointment.SaveFailed");
    }

    [Fact]
    public async Task Handle_ComObservacao_DevolveAObservacaoNormalizada()
    {
        var notes = AdministrativeNotes.Create("  Encaixe a pedido.  ").Value;

        var result = await Handler().Handle(Command(notes: notes), CancellationToken.None);

        result.Value.Notes.Should().Be("Encaixe a pedido.");
    }
}
