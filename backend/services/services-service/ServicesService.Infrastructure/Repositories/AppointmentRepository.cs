using Admin.SharedKernel.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;
using ServicesService.Infrastructure.Persistence;

namespace ServicesService.Infrastructure.Repositories;

public class AppointmentRepository : RepositoryBase<Appointment>, IAppointmentRepository
{
    private readonly TimeProvider _timeProvider;

    public AppointmentRepository(ServicesDataContext dbContext, TimeProvider timeProvider)
        : base(dbContext)
    {
        _timeProvider = timeProvider;
    }

    public Task<Appointment?> GetByIdAsync(Guid appointmentId, CancellationToken cancellationToken)
    {
        return Set.FirstOrDefaultAsync(appointment => appointment.Id == appointmentId, cancellationToken);
    }

    public Task<bool> HasUpcomingAppointmentsAsync(Guid clientId, CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow();

        return AnyAsync(appointment => appointment.ClientId == clientId && appointment.StartsAt > now, cancellationToken);
    }

    public Task<bool> HasAppointmentsAsync(Guid clientId, CancellationToken cancellationToken)
    {
        return AnyAsync(appointment => appointment.ClientId == clientId, cancellationToken);
    }

    public Task<bool> HasAppointmentsForServiceAsync(Guid serviceId, CancellationToken cancellationToken)
    {
        return AnyAsync(appointment => appointment.ServiceId == serviceId, cancellationToken);
    }

    public async Task<IReadOnlyList<Appointment>> ListOverlappingAsync(BlockedWindow window, int limit, CancellationToken cancellationToken)
    {
        // No window outlasts MaxMinutes, so the start bounds the rows the (TenantId, StartsAt) index reads.
        var earliestStart = window.From.AddMinutes(-BlockedWindow.MaxMinutes);
        var latestStart = window.Until.AddMinutes(BlockedWindow.MaxMinutes);

        return await Set
            .Where(appointment => appointment.StartsAt > earliestStart && appointment.StartsAt < latestStart)
            .Where(appointment => appointment.StartsAt.AddMinutes(-appointment.Buffer.BeforeMinutes) < window.Until && appointment.StartsAt.AddMinutes(appointment.Duration.DefaultMinutes + appointment.Buffer.AfterMinutes) > window.From)
            .OrderBy(appointment => appointment.StartsAt)
            .ThenBy(appointment => appointment.Id)
            .Take(limit)
            .ToListAsync(cancellationToken);
    }
}
