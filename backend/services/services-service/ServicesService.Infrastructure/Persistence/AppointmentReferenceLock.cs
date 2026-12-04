using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;

namespace ServicesService.Infrastructure.Persistence;

public class AppointmentReferenceLock(
    ServicesDataContext dbContext,
    ICurrentTenantProvider currentTenantProvider) : IAppointmentReferenceLock
{
    // A booking takes shared locks and a deletion the exclusive one, so whichever commits first is seen by the other.
    // The tenant predicate keeps an id from another tenant from locking that tenant's row.
    public async Task HoldForBookingAsync(Guid clientId, Guid serviceId, CancellationToken cancellationToken)
    {
        var tenantId = currentTenantProvider.TenantId;

        await EnsureTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Clients" WHERE "Id" = {clientId} AND "TenantId" = {tenantId} FOR SHARE""",
            cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Services" WHERE "Id" = {serviceId} AND "TenantId" = {tenantId} FOR SHARE""",
            cancellationToken);
    }

    public async Task HoldClientForDeletionAsync(Guid clientId, CancellationToken cancellationToken)
    {
        var tenantId = currentTenantProvider.TenantId;

        await EnsureTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Clients" WHERE "Id" = {clientId} AND "TenantId" = {tenantId} FOR UPDATE""",
            cancellationToken);
    }

    public async Task HoldServiceForDeletionAsync(Guid serviceId, CancellationToken cancellationToken)
    {
        var tenantId = currentTenantProvider.TenantId;

        await EnsureTransactionAsync(cancellationToken);
        await dbContext.Database.ExecuteSqlAsync(
            $"""SELECT 1 FROM services."Services" WHERE "Id" = {serviceId} AND "TenantId" = {tenantId} FOR UPDATE""",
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
