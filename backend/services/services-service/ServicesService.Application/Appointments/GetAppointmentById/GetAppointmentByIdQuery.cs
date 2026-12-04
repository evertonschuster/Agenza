using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Appointments.GetAppointmentById;

public sealed record GetAppointmentByIdQuery(
    [property: Description("ID do agendamento em formato UUID. Use o valor do campo id do agendamento.")]
    Guid AppointmentId) : IQuery<AppointmentResponse>;
