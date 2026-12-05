namespace ServicesService.Application.Appointments;

public sealed record AppointmentResponse(
    Guid Id,
    int Code,
    AppointmentClientSummary Client,
    AppointmentServiceSummary Service,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    AppointmentModality Modality,
    AppointmentStatus Status,
    int BeforeMinutes,
    int AfterMinutes,
    decimal Price,
    decimal MaxDiscountPercentage,
    string? Notes)
{
    public static AppointmentResponse FromAppointment(Appointment appointment, Client client, Service service)
    {
        var clientSummary = AppointmentClientSummary.FromClient(client);
        var serviceSummary = AppointmentServiceSummary.FromService(service);
        var buffer = appointment.ScheduleBuffer;
        var pricing = appointment.Pricing;

        return new AppointmentResponse(appointment.Id, appointment.Code, clientSummary, serviceSummary, appointment.StartsAt, appointment.EndsAt, appointment.Modality, appointment.Status, buffer.BeforeMinutes, buffer.AfterMinutes, pricing.Price, pricing.MaxDiscountPercentage, appointment.Notes?.Value);
    }
}
