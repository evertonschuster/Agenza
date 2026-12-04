namespace ServicesService.Application.Appointments;

public sealed record AppointmentClientSummary(Guid Id, string FullName)
{
    public static AppointmentClientSummary FromClient(Client client) => new(client.Id, client.FullName.Value);
}

public sealed record AppointmentServiceSummary(Guid Id, string Name)
{
    public static AppointmentServiceSummary FromService(Service service) => new(service.Id, service.Name);
}
