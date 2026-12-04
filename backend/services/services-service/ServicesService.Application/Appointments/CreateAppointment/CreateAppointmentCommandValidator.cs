using FluentValidation;

namespace ServicesService.Application.Appointments.CreateAppointment;

public sealed class CreateAppointmentCommandValidator : AbstractValidator<CreateAppointmentCommand>
{
    public CreateAppointmentCommandValidator(TimeProvider timeProvider)
    {
        RuleFor(command => command.ClientId)
            .NotEmpty()
            .WithErrorCode("Appointment.ClientRequired")
            .WithMessage("O cliente do agendamento é obrigatório.");

        RuleFor(command => command.ServiceId)
            .NotEmpty()
            .WithErrorCode("Appointment.ServiceRequired")
            .WithMessage("O serviço do agendamento é obrigatório.");

        RuleFor(command => command.StartsAt)
            .NotEqual(default(DateTimeOffset))
            .WithErrorCode("Appointment.StartsAtRequired")
            .WithMessage("O dia e a hora do agendamento são obrigatórios.");

        RuleFor(command => command.StartsAt)
            .Must(startsAt => Appointment.IsWithinReach(startsAt, timeProvider.GetUtcNow()))
            .WithErrorCode(Appointment.StartsAtOutOfRange.Code)
            .WithMessage(Appointment.StartsAtOutOfRange.Message)
            .When(command => command.StartsAt != default);

        RuleFor(command => command.Modality)
            .IsInEnum()
            .WithErrorCode(Appointment.ModalityInvalid.Code)
            .WithMessage(Appointment.ModalityInvalid.Message)
            .When(command => command.Modality is not null);
    }
}
