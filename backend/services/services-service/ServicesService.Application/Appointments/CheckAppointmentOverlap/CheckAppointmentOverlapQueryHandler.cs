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

    public async Task<Result<IReadOnlyList<AppointmentOverlapResponse>>> Handle(CheckAppointmentOverlapQuery query, CancellationToken cancellationToken)
    {
        var service = await serviceRepository.GetByIdAsync(query.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<IReadOnlyList<AppointmentOverlapResponse>>(AppointmentErrors.ServiceNotFound);
        }

        var window = BlockedWindow.Of(query.StartsAt, service.ScheduleBuffer.BeforeMinutes, service.Duration.DefaultMinutes, service.ScheduleBuffer.AfterMinutes);
        var overlapping = await appointmentRepository.ListOverlappingAsync(window, MaxResults, cancellationToken);
        var responses = await ToResponsesAsync(overlapping, cancellationToken);

        return Result.Success(responses);
    }

    private async Task<IReadOnlyList<AppointmentOverlapResponse>> ToResponsesAsync(IReadOnlyList<Appointment> appointments, CancellationToken cancellationToken)
    {
        if (appointments.Count == 0)
        {
            return [];
        }

        var clientsById = await LoadClientsByIdAsync(appointments, cancellationToken);
        var servicesById = await LoadServicesByIdAsync(appointments, cancellationToken);

        var responses = new List<AppointmentOverlapResponse>(appointments.Count);
        foreach (var appointment in appointments)
        {
            if (!clientsById.TryGetValue(appointment.ClientId, out var client)
                || !servicesById.TryGetValue(appointment.ServiceId, out var service))
            {
                continue;
            }

            responses.Add(new AppointmentOverlapResponse(appointment.Id, AppointmentClientSummary.FromClient(client), AppointmentServiceSummary.FromService(service), appointment.StartsAt, appointment.EndsAt));
        }

        return responses;
    }

    private async Task<Dictionary<Guid, Client>> LoadClientsByIdAsync(IReadOnlyList<Appointment> appointments, CancellationToken cancellationToken)
    {
        var clientIds = appointments
            .Select(appointment => appointment.ClientId)
            .Distinct()
            .ToList();
        var clients = await clientRepository.GetByIdsAsync(clientIds, cancellationToken);

        return clients.ToDictionary(client => client.Id);
    }

    private async Task<Dictionary<Guid, Service>> LoadServicesByIdAsync(IReadOnlyList<Appointment> appointments, CancellationToken cancellationToken)
    {
        var serviceIds = appointments
            .Select(appointment => appointment.ServiceId)
            .Distinct()
            .ToList();
        var services = await serviceRepository.GetByIdsAsync(serviceIds, cancellationToken);

        return services.ToDictionary(service => service.Id);
    }
}
