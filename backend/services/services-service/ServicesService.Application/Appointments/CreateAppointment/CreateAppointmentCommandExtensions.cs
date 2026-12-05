namespace ServicesService.Application.Appointments.CreateAppointment;

public static class CreateAppointmentCommandExtensions
{
    public static AppointmentData ToAppointmentData(this CreateAppointmentCommand command, Service service, AppointmentModality modality)
    {
        return new AppointmentData(command.ClientId, command.ServiceId, command.StartsAt, modality, service.Duration.DefaultMinutes, service.ScheduleBuffer, service.Pricing, command.Notes);
    }
}
