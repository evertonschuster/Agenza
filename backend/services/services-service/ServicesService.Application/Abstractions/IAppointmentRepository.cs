namespace ServicesService.Application.Abstractions;

public interface IAppointmentRepository
{
    Task<Appointment?> GetByIdAsync(Guid appointmentId, CancellationToken cancellationToken);

    Task<bool> HasUpcomingAppointmentsAsync(Guid clientId, CancellationToken cancellationToken);

    Task<bool> HasAppointmentsAsync(Guid clientId, CancellationToken cancellationToken);

    Task<bool> HasAppointmentsForServiceAsync(Guid serviceId, CancellationToken cancellationToken);

    // Appointments whose blocked time intersects [blockedFrom, blockedUntil); one that ends where another starts does not.
    Task<IReadOnlyList<Appointment>> ListOverlappingAsync(
        DateTimeOffset blockedFrom,
        DateTimeOffset blockedUntil,
        int limit,
        CancellationToken cancellationToken);

    void Add(Appointment appointment);
}
