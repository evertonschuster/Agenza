using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Appointments.CreateAppointment;

public sealed class CreateAppointmentCommandHandler(
    IAppointmentRepository appointmentRepository,
    IClientRepository clientRepository,
    IServiceRepository serviceRepository,
    ICodeGenerator codeGenerator,
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider) : ICommandHandler<CreateAppointmentCommand, AppointmentResponse>
{
    public async Task<Result<AppointmentResponse>> Handle(CreateAppointmentCommand command, CancellationToken cancellationToken)
    {
        var client = await clientRepository.GetByIdAsync(command.ClientId, cancellationToken);
        if (client is null)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.ClientNotFound);
        }

        var service = await serviceRepository.GetByIdAsync(command.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.ServiceNotFound);
        }

        var unavailable = FindUnavailableParty(client, service);
        if (unavailable is { } unavailableError)
        {
            return Result.Failure<AppointmentResponse>(unavailableError);
        }

        var modality = Appointment.ResolveModality(service.Modality.AttendsInPerson, service.Modality.AttendsOnline, command.Modality);
        if (modality.IsFailure)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.ModalityRefused(modality.Error));
        }

        var code = await codeGenerator.GetNextCodeAsync<Appointment>(cancellationToken);
        var data = command.ToAppointmentData(service, modality.Value);
        var created = Appointment.Create(code, data, timeProvider.GetUtcNow());
        if (created.IsFailure)
        {
            await unitOfWork.RollbackAsync(cancellationToken);
            return Result.Failure<AppointmentResponse>(created.Error.ToApplicationError());
        }

        var appointment = created.Value;
        appointmentRepository.Add(appointment);

        var saved = await unitOfWork.SaveChangesAsync(cancellationToken);
        if (saved.IsFailure)
        {
            return Result.Failure<AppointmentResponse>(AppointmentErrors.SaveFailed);
        }

        return AppointmentResponse.FromAppointment(appointment, client, service);
    }

    private static Error? FindUnavailableParty(Client client, Service service)
    {
        if (client.Status == Status.Inactive)
        {
            return AppointmentErrors.ClientInactive;
        }

        if (service.Status == Status.Inactive)
        {
            return AppointmentErrors.ServiceInactive;
        }

        return null;
    }
}
