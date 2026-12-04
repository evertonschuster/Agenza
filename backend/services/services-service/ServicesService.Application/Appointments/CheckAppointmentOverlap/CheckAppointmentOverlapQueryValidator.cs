using FluentValidation;

namespace ServicesService.Application.Appointments.CheckAppointmentOverlap;

public sealed class CheckAppointmentOverlapQueryValidator : AbstractValidator<CheckAppointmentOverlapQuery>
{
    public CheckAppointmentOverlapQueryValidator(TimeProvider timeProvider)
    {
        RuleFor(query => query.ServiceId)
            .NotEmpty()
            .WithErrorCode("Appointment.ServiceRequired")
            .WithMessage("O serviço do agendamento é obrigatório.");

        RuleFor(query => query.StartsAt)
            .NotEqual(default(DateTimeOffset))
            .WithErrorCode("Appointment.StartsAtRequired")
            .WithMessage("O dia e a hora do agendamento são obrigatórios.");

        RuleFor(query => query.StartsAt)
            .Must(startsAt => Appointment.IsWithinReach(startsAt, timeProvider.GetUtcNow()))
            .WithErrorCode(Appointment.StartsAtOutOfRange.Code)
            .WithMessage(Appointment.StartsAtOutOfRange.Message)
            .When(query => query.StartsAt != default);
    }
}
