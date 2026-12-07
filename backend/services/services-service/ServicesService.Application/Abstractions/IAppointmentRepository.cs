namespace ServicesService.Application.Abstractions;

public interface IAppointmentRepository
{
    Task<Appointment?> GetByIdAsync(Guid appointmentId, CancellationToken cancellationToken);

    Task<bool> HasUpcomingAppointmentsAsync(Guid clientId, CancellationToken cancellationToken);

    Task<bool> HasAppointmentsAsync(Guid clientId, CancellationToken cancellationToken);

    Task<bool> HasAppointmentsForServiceAsync(Guid serviceId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Appointment>> ListOverlappingAsync(DateTimeOffset startsAt, DateTimeOffset endsAt, int limit, CancellationToken cancellationToken);

    void Add(Appointment appointment);
}
