using FluentValidation;

namespace ServicesService.Application.Appointments.CheckAppointmentOverlap;

public sealed class CheckAppointmentOverlapQueryValidator : AbstractValidator<CheckAppointmentOverlapQuery>
{
    public CheckAppointmentOverlapQueryValidator()
    {
        RuleFor(query => query.ServiceId)
            .NotEmpty()
            .WithErrorCode("Appointment.ServiceRequired")
            .WithMessage("O serviço do agendamento é obrigatório.");

        RuleFor(query => query.StartsAt)
            .NotEqual(default(DateTimeOffset))
            .WithErrorCode("Appointment.StartsAtRequired")
            .WithMessage("O dia e a hora do agendamento são obrigatórios.");
    }
}
