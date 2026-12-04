using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Appointments.CheckAppointmentOverlap;

public sealed class CheckAppointmentOverlapQueryHandler(
    IAppointmentRepository appointmentRepository,
    IClientRepository clientRepository,
    IServiceRepository serviceRepository)
    : IQueryHandler<CheckAppointmentOverlapQuery, IReadOnlyList<AppointmentOverlapResponse>>
{
    public const int MaxResults = 20;

    public async Task<Result<IReadOnlyList<AppointmentOverlapResponse>>> Handle(
        CheckAppointmentOverlapQuery query,
        CancellationToken cancellationToken)
    {
        var service = await serviceRepository.GetByIdAsync(query.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<IReadOnlyList<AppointmentOverlapResponse>>(
                Error.NotFound("Service.NotFound", "O serviço não foi encontrado."));
        }

        var blockedFrom = Appointment.BlockedFromFor(query.StartsAt, service.ScheduleBuffer.BeforeMinutes);
        var blockedUntil = Appointment.BlockedUntilFor(
            query.StartsAt,
            service.Duration.DefaultMinutes,
            service.ScheduleBuffer.AfterMinutes);

        var overlapping = await appointmentRepository.ListOverlappingAsync(
            blockedFrom,
            blockedUntil,
            MaxResults,
            cancellationToken);

        var clientIds = overlapping.Select(appointment => appointment.ClientId).Distinct().ToList();
        var serviceIds = overlapping.Select(appointment => appointment.ServiceId).Distinct().ToList();
        var clients = await clientRepository.GetByIdsAsync(clientIds, cancellationToken);
        var services = await serviceRepository.GetByIdsAsync(serviceIds, cancellationToken);

        var clientsById = clients.ToDictionary(client => client.Id);
        var servicesById = services.ToDictionary(found => found.Id);

        var overlaps = overlapping
            .Where(appointment => clientsById.ContainsKey(appointment.ClientId))
            .Where(appointment => servicesById.ContainsKey(appointment.ServiceId))
            .Select(appointment => new AppointmentOverlapResponse(
                appointment.Id,
                AppointmentClientSummary.FromClient(clientsById[appointment.ClientId]),
                AppointmentServiceSummary.FromService(servicesById[appointment.ServiceId]),
                appointment.StartsAt,
                appointment.EndsAt))
            .ToList();

        return overlaps;
    }
}
