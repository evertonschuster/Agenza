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

        var endsAt = query.StartsAt.AddMinutes(service.Duration.DefaultMinutes);
        var overlapping = await appointmentRepository.ListOverlappingAsync(query.StartsAt, endsAt, MaxResults, cancellationToken);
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

        return appointments
            .Where(appointment => IsResolvable(appointment, clientsById, servicesById))
            .Select(appointment => ToResponse(appointment, clientsById, servicesById))
            .ToList();
    }

    private static bool IsResolvable(Appointment appointment, Dictionary<Guid, Client> clientsById, Dictionary<Guid, Service> servicesById)
    {
        if (!clientsById.ContainsKey(appointment.ClientId))
        {
            return false;
        }

        return servicesById.ContainsKey(appointment.ServiceId);
    }

    private static AppointmentOverlapResponse ToResponse(Appointment appointment, Dictionary<Guid, Client> clientsById, Dictionary<Guid, Service> servicesById)
    {
        var client = clientsById[appointment.ClientId];
        var service = servicesById[appointment.ServiceId];

        return AppointmentOverlapResponse.FromAppointment(appointment, client, service);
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
