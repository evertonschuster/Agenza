using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Appointments.CheckAppointmentOverlap;

public sealed record CheckAppointmentOverlapQuery(
    [property: Description("ID do serviço que se pretende agendar, em formato UUID.")]
    Guid ServiceId,
    [property: Description("Dia e hora pretendidos como instante em UTC (por exemplo 2026-12-10T17:00:00Z).")]
    DateTimeOffset StartsAt) : IQuery<IReadOnlyList<AppointmentOverlapResponse>>;

public sealed record AppointmentOverlapResponse(
    Guid Id,
    int Code,
    AppointmentClientSummary Client,
    AppointmentServiceSummary Service,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt)
{
    public static AppointmentOverlapResponse FromAppointment(Appointment appointment, Client client, Service service)
    {
        var clientSummary = AppointmentClientSummary.FromClient(client);
        var serviceSummary = AppointmentServiceSummary.FromService(service);

        return new AppointmentOverlapResponse(appointment.Id, appointment.Code, clientSummary, serviceSummary, appointment.StartsAt, appointment.EndsAt);
    }
}
