namespace ServicesService.Application.Appointments.CreateAppointment;

public static class CreateAppointmentCommandExtensions
{
    public static AppointmentData ToAppointmentData(
        this CreateAppointmentCommand command,
        Service service,
        AppointmentModality modality)
    {
        var duration = BookedDuration.Create(
            service.Duration.MinMinutes,
            service.Duration.DefaultMinutes,
            service.Duration.MaxMinutes);
        var buffer = BookedBuffer.Create(service.ScheduleBuffer.BeforeMinutes, service.ScheduleBuffer.AfterMinutes);

        return new AppointmentData(
            command.ClientId,
            command.ServiceId,
            command.StartsAt,
            modality,
            duration.Value,
            buffer.Value,
            service.Pricing,
            command.Notes);
    }
}
