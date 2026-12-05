using ServicesService.Application.Appointments.CheckAppointmentOverlap;
using ServicesService.Tests.Clients;

namespace ServicesService.Tests.Appointments.CheckAppointmentOverlap;

public class CheckAppointmentOverlapQueryValidatorTests
{
    private readonly CheckAppointmentOverlapQueryValidator _validator = new(new FixedTimeProvider(AppointmentTestData.Now));

    [Fact]
    public async Task Validate_ComServicoEHorario_Aceita()
    {
        var query = new CheckAppointmentOverlapQuery(Guid.NewGuid(), AppointmentTestData.Tomorrow);

        var result = await _validator.ValidateAsync(query, TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_ComHorarioQueJaPassou_Aceita()
    {
        var query = new CheckAppointmentOverlapQuery(Guid.NewGuid(), AppointmentTestData.Now.AddDays(-30));

        var result = await _validator.ValidateAsync(query, TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_SemServico_Recusa()
    {
        var query = new CheckAppointmentOverlapQuery(Guid.Empty, AppointmentTestData.Tomorrow);

        var result = await _validator.ValidateAsync(query, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == "Appointment.ServiceRequired");
    }

    [Fact]
    public async Task Validate_SemHorario_RecusaSemChecarOLimite()
    {
        var query = new CheckAppointmentOverlapQuery(Guid.NewGuid(), default);

        var result = await _validator.ValidateAsync(query, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == "Appointment.StartsAtRequired");
    }

    [Fact]
    public async Task Validate_ComHorarioNoFimDoCalendario_RecusaAntesDeSomarMinutos()
    {
        var query = new CheckAppointmentOverlapQuery(Guid.NewGuid(), DateTimeOffset.MaxValue);

        var result = await _validator.ValidateAsync(query, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.ErrorCode == Appointment.StartsAtOutOfRange.Code);
    }
}
