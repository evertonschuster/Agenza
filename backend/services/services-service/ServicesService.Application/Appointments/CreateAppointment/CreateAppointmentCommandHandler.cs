using Admin.SharedKernel;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Appointments.CreateAppointment;

// An overlap with another appointment never refuses a booking: CheckAppointmentOverlap is the warning, the owner decides.
public sealed class CreateAppointmentCommandHandler(
    IAppointmentRepository appointmentRepository,
    IClientRepository clientRepository,
    IServiceRepository serviceRepository,
    IAppointmentReferenceLock referenceLock,
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider) : ICommandHandler<CreateAppointmentCommand, AppointmentResponse>
{
    public async Task<Result<AppointmentResponse>> Handle(
        CreateAppointmentCommand command,
        CancellationToken cancellationToken)
    {
        await referenceLock.HoldForBookingAsync(command.ClientId, command.ServiceId, cancellationToken);

        var client = await clientRepository.GetByIdAsync(command.ClientId, cancellationToken);
        if (client is null)
        {
            return Result.Failure<AppointmentResponse>(Error.NotFound("Client.NotFound", "A pessoa não foi encontrada."));
        }

        var service = await serviceRepository.GetByIdAsync(command.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure<AppointmentResponse>(
                Error.NotFound("Service.NotFound", "O serviço não foi encontrado."));
        }

        if (client.Status == Status.Inactive)
        {
            return Result.Failure<AppointmentResponse>(Error.Conflict(
                "Appointment.ClientInactive",
                "A pessoa está inativa e não pode receber agendamentos.",
                field: "ClientId"));
        }

        if (service.Status == Status.Inactive)
        {
            return Result.Failure<AppointmentResponse>(Error.Conflict(
                "Appointment.ServiceInactive",
                "O serviço está indisponível para agendamento.",
                field: "ServiceId"));
        }

        var modalityResult = Appointment.ResolveModality(
            service.Modality.AttendsInPerson,
            service.Modality.AttendsOnline,
            command.Modality);
        if (modalityResult.IsFailure)
        {
            return Result.Failure<AppointmentResponse>(Error.Conflict(
                modalityResult.Error.Code,
                modalityResult.Error.Message,
                field: "Modality"));
        }

        var data = command.ToAppointmentData(service, modalityResult.Value);
        var appointmentResult = Appointment.Create(data, timeProvider.GetUtcNow());
        if (appointmentResult.IsFailure)
        {
            return Result.Failure<AppointmentResponse>(appointmentResult.Error.ToApplicationError());
        }

        var appointment = appointmentResult.Value;
        appointmentRepository.Add(appointment);

        var saveResult = await unitOfWork.SaveChangesAsync(cancellationToken);
        if (saveResult.IsFailure)
        {
            return Result.Failure<AppointmentResponse>(Error.Conflict(
                "Appointment.SaveFailed",
                "Não foi possível salvar o agendamento. Tente novamente."));
        }

        return AppointmentResponse.FromAppointment(appointment, client, service);
    }
}
