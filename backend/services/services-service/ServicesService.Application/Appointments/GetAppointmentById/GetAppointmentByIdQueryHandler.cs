using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Appointments.GetAppointmentById;

public sealed class GetAppointmentByIdQueryHandler(
    IAppointmentRepository appointmentRepository,
    IClientRepository clientRepository,
    IServiceRepository serviceRepository) : IQueryHandler<GetAppointmentByIdQuery, AppointmentResponse>
{
    public async Task<Result<AppointmentResponse>> Handle(GetAppointmentByIdQuery query, CancellationToken cancellationToken)
    {
        var appointment = await appointmentRepository.GetByIdAsync(query.AppointmentId, cancellationToken);
        if (appointment is null)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.AppointmentNotFound);
        }

        var client = await clientRepository.GetByIdAsync(appointment.ClientId, cancellationToken);
        if (client is null)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.ClientNotFound);
        }

        var service = await serviceRepository.GetByIdAsync(appointment.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.ServiceNotFound);
        }

        return AppointmentResponse.FromAppointment(appointment, client, service);
    }
}
