namespace ServicesService.Application.Appointments.CreateAppointment;

public static class CreateAppointmentCommandExtensions
{
    public static AppointmentData ToAppointmentData(this CreateAppointmentCommand command, Service service, AppointmentModality modality)
    {
        var buffer = BookedBuffer.Create(service.ScheduleBuffer.BeforeMinutes, service.ScheduleBuffer.AfterMinutes);

        return new AppointmentData(command.ClientId, command.ServiceId, command.StartsAt, modality, service.Duration.DefaultMinutes, buffer.Value, service.Pricing, command.Notes);
    }
}
