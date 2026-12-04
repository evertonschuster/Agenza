namespace ServicesService.Application.Abstractions;

// Each call opens the transaction that IUnitOfWork commits and holds a row lock until then. A missing row is not
// reported here: the reads that follow answer NotFound.
public interface IAppointmentReferenceLock
{
    Task HoldForBookingAsync(Guid clientId, Guid serviceId, CancellationToken cancellationToken);

    Task HoldClientForDeletionAsync(Guid clientId, CancellationToken cancellationToken);

    Task HoldServiceForDeletionAsync(Guid serviceId, CancellationToken cancellationToken);
}
