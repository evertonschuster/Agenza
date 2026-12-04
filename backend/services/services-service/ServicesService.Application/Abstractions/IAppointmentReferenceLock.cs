namespace ServicesService.Application.Abstractions;

// Serializes a booking against the deletion of the person or the service it references.
// Each call opens the transaction that IUnitOfWork commits and takes a row lock held until then; a missing
// row is not reported here, the reads that follow already answer NotFound.
public interface IAppointmentReferenceLock
{
    Task HoldForBookingAsync(Guid clientId, Guid serviceId, CancellationToken cancellationToken);

    Task HoldClientForDeletionAsync(Guid clientId, CancellationToken cancellationToken);

    Task HoldServiceForDeletionAsync(Guid serviceId, CancellationToken cancellationToken);
}
