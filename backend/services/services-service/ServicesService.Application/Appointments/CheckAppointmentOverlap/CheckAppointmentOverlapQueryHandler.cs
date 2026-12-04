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

        var (blockedFrom, blockedUntil) = BlockedWindowFor(service, query.StartsAt);
        var overlapping = await appointmentRepository.ListOverlappingAsync(
            blockedFrom,
            blockedUntil,
            MaxResults,
            cancellationToken);

        return Result.Success(await ToResponsesAsync(overlapping, cancellationToken));
    }

    private static (DateTimeOffset From, DateTimeOffset Until) BlockedWindowFor(Service service, DateTimeOffset startsAt) =>
        (Appointment.BlockedFromFor(startsAt, service.ScheduleBuffer.BeforeMinutes),
         Appointment.BlockedUntilFor(startsAt, service.Duration.DefaultMinutes, service.ScheduleBuffer.AfterMinutes));

    private async Task<IReadOnlyList<AppointmentOverlapResponse>> ToResponsesAsync(
        IReadOnlyList<Appointment> appointments,
        CancellationToken cancellationToken)
    {
        if (appointments.Count == 0)
        {
            return [];
        }

        var clients = await clientRepository.GetByIdsAsync(
            appointments.Select(appointment => appointment.ClientId).Distinct().ToList(),
            cancellationToken);
        var services = await serviceRepository.GetByIdsAsync(
            appointments.Select(appointment => appointment.ServiceId).Distinct().ToList(),
            cancellationToken);

        var clientsById = clients.ToDictionary(client => client.Id);
        var servicesById = services.ToDictionary(service => service.Id);

        var responses = new List<AppointmentOverlapResponse>(appointments.Count);
        foreach (var appointment in appointments)
        {
            if (clientsById.TryGetValue(appointment.ClientId, out var client)
                && servicesById.TryGetValue(appointment.ServiceId, out var service))
            {
                responses.Add(new AppointmentOverlapResponse(
                    appointment.Id,
                    AppointmentClientSummary.FromClient(client),
                    AppointmentServiceSummary.FromService(service),
                    appointment.StartsAt,
                    appointment.EndsAt));
            }
        }

        return responses;
    }
}
