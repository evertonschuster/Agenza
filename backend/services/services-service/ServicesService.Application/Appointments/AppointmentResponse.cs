namespace ServicesService.Application.Appointments;

public sealed record AppointmentResponse(
    Guid Id,
    AppointmentClientSummary Client,
    AppointmentServiceSummary Service,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    AppointmentModality Modality,
    AppointmentStatus Status,
    int MinMinutes,
    int DefaultMinutes,
    int MaxMinutes,
    int BeforeMinutes,
    int AfterMinutes,
    decimal Price,
    decimal MaxDiscountPercentage,
    string? Notes)
{
    public static AppointmentResponse FromAppointment(Appointment appointment, Client client, Service service)
    {
        return new AppointmentResponse(
            appointment.Id,
            AppointmentClientSummary.FromClient(client),
            AppointmentServiceSummary.FromService(service),
            appointment.StartsAt,
            appointment.EndsAt,
            appointment.Modality,
            appointment.Status,
            appointment.Duration.MinMinutes,
            appointment.Duration.DefaultMinutes,
            appointment.Duration.MaxMinutes,
            appointment.Buffer.BeforeMinutes,
            appointment.Buffer.AfterMinutes,
            appointment.Pricing.Price,
            appointment.Pricing.MaxDiscountPercentage,
            appointment.Notes?.Value);
    }
}
