using FluentValidation;

namespace ServicesService.Application.Appointments.GetAppointmentById;

public sealed class GetAppointmentByIdQueryValidator : AbstractValidator<GetAppointmentByIdQuery>
{
    public GetAppointmentByIdQueryValidator()
    {
        RuleFor(query => query.AppointmentId)
            .NotEmpty()
            .WithErrorCode("Appointment.IdRequired")
            .WithMessage("O id do agendamento é obrigatório.");
    }
}
