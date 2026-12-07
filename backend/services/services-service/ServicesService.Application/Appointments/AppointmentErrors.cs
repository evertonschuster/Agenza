using Admin.SharedKernel;

namespace ServicesService.Application.Appointments;

public static class AppointmentErrors
{
    public static readonly Error AppointmentNotFound = Error.NotFound("Appointment.NotFound", "O agendamento não foi encontrado.");

    public static readonly Error ClientNotFound = Error.NotFound("Client.NotFound", "A pessoa não foi encontrada.");

    public static readonly Error ServiceNotFound = Error.NotFound("Service.NotFound", "O serviço não foi encontrado.");

    public static readonly Error ClientInactive = Error.Conflict("Appointment.ClientInactive", "A pessoa está inativa e não pode receber agendamentos.", field: "ClientId");

    public static readonly Error ServiceInactive = Error.Conflict("Appointment.ServiceInactive", "O serviço está indisponível para agendamento.", field: "ServiceId");

    public static readonly Error SaveFailed = Error.Conflict("Appointment.SaveFailed", "Não foi possível salvar o agendamento. Tente novamente.");

    public static Error ModalityRefused(DomainError reason)
    {
        return Error.Conflict(reason.Code, reason.Message, field: "Modality");
    }
}
