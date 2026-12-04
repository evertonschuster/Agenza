using ServicesService.Application.Appointments.CreateAppointment;
using ServicesService.Tests.Clients;

namespace ServicesService.Tests.Appointments.CreateAppointment;

public class CreateAppointmentCommandValidatorTests
{
    private readonly CreateAppointmentCommandValidator _validator = new(new FixedTimeProvider(AppointmentTestData.Now));

    private static CreateAppointmentCommand Command(
        Guid? clientId = null,
        Guid? serviceId = null,
        DateTimeOffset? startsAt = null,
        AppointmentModality? modality = null) =>
        new(clientId ?? Guid.NewGuid(), serviceId ?? Guid.NewGuid(), startsAt ?? AppointmentTestData.Tomorrow, modality);

    [Fact]
    public async Task Validate_ComClienteServicoEHorario_Aceita()
    {
        var result = await _validator.ValidateAsync(Command(), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_ComHorarioQueJaPassou_Aceita()
    {
        var result = await _validator.ValidateAsync(Command(startsAt: AppointmentTestData.Now.AddDays(-30)), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_SemCliente_RecusaComOCodigoDoCliente()
    {
        var result = await _validator.ValidateAsync(Command(clientId: Guid.Empty), TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == "Appointment.ClientRequired");
    }

    [Fact]
    public async Task Validate_SemServico_RecusaComOCodigoDoServico()
    {
        var result = await _validator.ValidateAsync(Command(serviceId: Guid.Empty), TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == "Appointment.ServiceRequired");
    }

    [Fact]
    public async Task Validate_SemHorario_RecusaSoPelaFaltaDoHorario()
    {
        var result = await _validator.ValidateAsync(Command(startsAt: default(DateTimeOffset)), TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle()
            .Which.ErrorCode.Should().Be("Appointment.StartsAtRequired");
    }

    [Theory]
    [InlineData(-6)]
    [InlineData(6)]
    public async Task Validate_ComHorarioAMaisDeCincoAnos_RecusaComOCodigoDoDominio(int years)
    {
        var result = await _validator.ValidateAsync(Command(startsAt: AppointmentTestData.Now.AddYears(years)), TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == Appointment.StartsAtOutOfRange.Code);
    }

    [Fact]
    public async Task Validate_ComModalidadeInexistente_RecusaComOCodigoDoDominio()
    {
        var result = await _validator.ValidateAsync(Command(modality: (AppointmentModality)99), TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == Appointment.ModalityInvalid.Code);
    }

    [Theory]
    [InlineData(AppointmentModality.InPerson)]
    [InlineData(AppointmentModality.Online)]
    public async Task Validate_ComModalidadeValida_Aceita(AppointmentModality modality)
    {
        var result = await _validator.ValidateAsync(Command(modality: modality), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }
}
