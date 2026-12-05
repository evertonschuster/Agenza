using ServicesService.Application.Appointments.CreateAppointment;

namespace ServicesService.Tests.Appointments;

public class AppointmentTests
{
    [Fact]
    public void Create_ComClienteServicoDiaEHora_NasceAgendado()
    {
        var data = AppointmentTestData.Data();

        var result = Appointment.Create(1, data, AppointmentTestData.Now);

        result.IsSuccess.Should().BeTrue();
        var appointment = result.Value;
        appointment.Status.Should().Be(AppointmentStatus.Scheduled);
        appointment.ClientId.Should().Be(data.ClientId);
        appointment.ServiceId.Should().Be(data.ServiceId);
        appointment.StartsAt.Should().Be(AppointmentTestData.Tomorrow);
        appointment.Id.Should().NotBe(Guid.Empty);
    }

    [Fact]
    public void Create_ComHorarioQueJaPassou_PermiteMarcar()
    {
        var yesterday = AppointmentTestData.Now.AddDays(-1);

        var result = Appointment.Create(1, AppointmentTestData.Data(startsAt: yesterday), AppointmentTestData.Now);

        result.IsSuccess.Should().BeTrue();
        result.Value.Status.Should().Be(AppointmentStatus.Scheduled);
    }

    [Fact]
    public void Create_UsaADuracaoPadraoDoServicoComoReferencia()
    {
        var appointment = AppointmentTestData.NewAppointment();

        appointment.Code.Should().Be(1);
        appointment.EndsAt.Should().Be(appointment.StartsAt.AddMinutes(45));
    }

    [Fact]
    public void Create_GuardaFimPreparoIntervaloPrecoEDescontoMaximo()
    {
        var appointment = AppointmentTestData.NewAppointment();

        appointment.Code.Should().Be(1);
        appointment.EndsAt.Should().Be(appointment.StartsAt.AddMinutes(45));
        appointment.ScheduleBuffer.BeforeMinutes.Should().Be(10);
        appointment.ScheduleBuffer.AfterMinutes.Should().Be(5);
        appointment.Pricing.Price.Should().Be(120.00m);
        appointment.Pricing.MaxDiscountPercentage.Should().Be(15m);
    }

    [Fact]
    public void Create_ComHorarioEmOutroFuso_GuardaOInstanteEmUtc()
    {
        var saoPaulo = new DateTimeOffset(2026, 12, 5, 14, 0, 0, TimeSpan.FromHours(-3));

        var appointment = Appointment.Create(1, AppointmentTestData.Data(startsAt: saoPaulo), AppointmentTestData.Now).Value;

        appointment.StartsAt.Offset.Should().Be(TimeSpan.Zero);
        appointment.StartsAt.Should().Be(saoPaulo);
    }

    [Fact]
    public void Create_ComObservacao_GuardaAObservacao()
    {
        var notes = AdministrativeNotes.Create("Encaixe a pedido da cliente.").Value;

        var appointment = Appointment.Create(1, AppointmentTestData.Data(notes: notes), AppointmentTestData.Now).Value;

        appointment.Notes!.Value.Should().Be("Encaixe a pedido da cliente.");
    }

    [Theory]
    [InlineData(-6)]
    [InlineData(6)]
    public void Create_ComHorarioAMaisDeCincoAnos_Recusa(int years)
    {
        var far = AppointmentTestData.Now.AddYears(years);

        var result = Appointment.Create(1, AppointmentTestData.Data(startsAt: far), AppointmentTestData.Now);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Appointment.StartsAtOutOfRange);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-30)]
    public void Create_ComDuracaoMenorQueUmMinuto_Recusa(int minutes)
    {
        var data = AppointmentTestData.Data() with { DurationMinutes = minutes };

        var result = Appointment.Create(1, data, AppointmentTestData.Now);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Appointment.DurationInvalid);
    }

    [Fact]
    public void Create_ComModalidadeInexistente_Recusa()
    {
        var data = AppointmentTestData.Data(modality: (AppointmentModality)99);

        var result = Appointment.Create(1, data, AppointmentTestData.Now);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Appointment.ModalityInvalid);
    }

    [Fact]
    public void ResolveModality_ComServicoSoPresencial_FixaPresencial()
    {
        var result = Appointment.ResolveModality(true, false, null);

        result.Value.Should().Be(AppointmentModality.InPerson);
    }

    [Fact]
    public void ResolveModality_ComServicoSoOnline_FixaOnline()
    {
        var result = Appointment.ResolveModality(false, true, null);

        result.Value.Should().Be(AppointmentModality.Online);
    }

    [Theory]
    [InlineData(true, false, AppointmentModality.InPerson)]
    [InlineData(false, true, AppointmentModality.Online)]
    public void ResolveModality_ComServicoDeUmaModalidadeEMesmaEscolha_Aceita(bool inPerson, bool online, AppointmentModality requested)
    {
        var result = Appointment.ResolveModality(inPerson, online, requested);

        result.Value.Should().Be(requested);
    }

    [Theory]
    [InlineData(true, false, AppointmentModality.Online)]
    [InlineData(false, true, AppointmentModality.InPerson)]
    public void ResolveModality_ComEscolhaQueOServicoNaoAtende_Recusa(bool inPerson, bool online, AppointmentModality requested)
    {
        var result = Appointment.ResolveModality(inPerson, online, requested);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Appointment.ModalityNotOffered);
    }

    [Fact]
    public void ResolveModality_ComServicoAmbosESemEscolha_ExigeAEscolha()
    {
        var result = Appointment.ResolveModality(true, true, null);

        result.IsFailure.Should().BeTrue();
        result.Error.Should().Be(Appointment.ModalityRequired);
    }

    [Theory]
    [InlineData(AppointmentModality.InPerson)]
    [InlineData(AppointmentModality.Online)]
    public void ResolveModality_ComServicoAmbosEEscolha_UsaAEscolha(AppointmentModality requested)
    {
        var result = Appointment.ResolveModality(true, true, requested);

        result.Value.Should().Be(requested);
    }

    [Fact]
    public void AgendamentoExistente_NaoMudaQuandoOServicoEEditadoDepois()
    {
        var service = AppointmentTestData.NewService();
        var data = new CreateAppointmentCommand(Guid.NewGuid(), service.Id, AppointmentTestData.Tomorrow)
            .ToAppointmentData(service, AppointmentModality.InPerson);
        var appointment = Appointment.Create(1, data, AppointmentTestData.Now).Value;

        var edited = new ServiceData("Limpeza de pele premium", null, ServiceDuration.Create(60, 90, 120).Value, ScheduleBuffer.Create(20, 15).Value, Pricing.Create(300.00m, 5m).Value, null, ServiceModality.Create(true, true).Value);
        service.Update(edited).IsSuccess.Should().BeTrue();

        appointment.Code.Should().Be(1);
        appointment.EndsAt.Should().Be(appointment.StartsAt.AddMinutes(45));
        appointment.ScheduleBuffer.BeforeMinutes.Should().Be(10);
        appointment.ScheduleBuffer.AfterMinutes.Should().Be(5);
        appointment.Pricing.Price.Should().Be(120.00m);
        appointment.Pricing.MaxDiscountPercentage.Should().Be(15m);
        appointment.Code.Should().Be(1);
        appointment.EndsAt.Should().Be(appointment.StartsAt.AddMinutes(45));
    }
}
