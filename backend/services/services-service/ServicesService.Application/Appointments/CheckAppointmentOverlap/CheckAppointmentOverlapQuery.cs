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
    AppointmentClientSummary Client,
    AppointmentServiceSummary Service,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt);
