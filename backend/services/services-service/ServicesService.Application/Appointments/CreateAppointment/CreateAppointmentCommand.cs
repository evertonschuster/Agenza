using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Appointments.CreateAppointment;

public sealed record CreateAppointmentCommand(
    [property: Description("ID do cliente ativo em formato UUID.")]
    Guid ClientId,
    [property: Description("ID do serviço ativo em formato UUID.")]
    Guid ServiceId,
    [property: Description("Dia e hora do agendamento como instante em UTC (por exemplo 2026-12-10T17:00:00Z). Aceita horário passado ou futuro, até 5 anos de distância.")]
    DateTimeOffset StartsAt,
    [property: Description("inPerson ou online. Obrigatório quando o serviço atende nos dois formatos; nos demais casos é definido pelo serviço.")]
    AppointmentModality? Modality = null,
    [property: Description("Observação curta da equipe sobre o agendamento, com até 500 caracteres. Omita se não houver.")]
    AdministrativeNotes? Notes = null) : ICommand<AppointmentResponse>;
