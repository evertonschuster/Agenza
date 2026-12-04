using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;

namespace ServicesService.Infrastructure.Persistence;

public class AppointmentReferenceLock(ServicesDataContext dbContext) : IAppointmentReferenceLock
{
    // Shared locks let bookings run together; a deletion takes the exclusive one and waits for them, then
    // its own appointment check sees what they committed. The reverse order makes the booking's later reads
    // find the row soft-deleted.
    public async Task HoldForBookingAsync(Guid clientId, Guid serviceId, CancellationToken cancellationToken)
    {
        await EnsureTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Clients" WHERE "Id" = {clientId} FOR SHARE""",
            cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Services" WHERE "Id" = {serviceId} FOR SHARE""",
            cancellationToken);
    }

    public async Task HoldClientForDeletionAsync(Guid clientId, CancellationToken cancellationToken)
    {
        await EnsureTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Clients" WHERE "Id" = {clientId} FOR UPDATE""",
            cancellationToken);
    }

    public async Task HoldServiceForDeletionAsync(Guid serviceId, CancellationToken cancellationToken)
    {
        await EnsureTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Services" WHERE "Id" = {serviceId} FOR UPDATE""",
            cancellationToken);
    }

    private async Task EnsureTransactionAsync(CancellationToken cancellationToken)
    {
        if (dbContext.Database.CurrentTransaction is null)
        {
            await dbContext.Database.BeginTransactionAsync(cancellationToken);
        }
    }
}
