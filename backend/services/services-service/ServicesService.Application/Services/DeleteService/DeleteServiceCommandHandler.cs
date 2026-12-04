using Admin.SharedKernel;
using Microsoft.Extensions.Logging;
using ServicesService.Application.Abstractions;

namespace ServicesService.Application.Services.DeleteService;

public sealed class DeleteServiceCommandHandler : ICommandHandler<DeleteServiceCommand>
{
    private readonly IServiceRepository _serviceRepository;
    private readonly IAppointmentRepository _appointmentRepository;
    private readonly IAppointmentReferenceLock _referenceLock;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<DeleteServiceCommandHandler> _logger;

    public DeleteServiceCommandHandler(
        IServiceRepository serviceRepository,
        IAppointmentRepository appointmentRepository,
        IAppointmentReferenceLock referenceLock,
        IUnitOfWork unitOfWork,
        ILogger<DeleteServiceCommandHandler> logger)
    {
        _serviceRepository = serviceRepository;
        _appointmentRepository = appointmentRepository;
        _referenceLock = referenceLock;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<Result> Handle(DeleteServiceCommand command, CancellationToken cancellationToken)
    {
        await _referenceLock.HoldServiceForDeletionAsync(command.ServiceId, cancellationToken);

        var service = await _serviceRepository.GetByIdAsync(command.ServiceId, cancellationToken);
        if (service is null)
        {
            return Result.Failure(
                Error.NotFound("Service.NotFound", $"Serviço '{command.ServiceId}' não foi encontrado."));
        }

        var hasAppointments = await _appointmentRepository.HasAppointmentsForServiceAsync(service.Id, cancellationToken);
        if (hasAppointments)
        {
            return Result.Failure(Error.Conflict(
                "Service.HasAppointments",
                "Não é possível excluir este serviço porque ele tem agendamentos registrados. Se ele não for mais oferecido, torne-o indisponível."));
        }

        _serviceRepository.Remove(service);

        var saveResult = await _unitOfWork.SaveChangesAsync(cancellationToken);
        if (saveResult.IsFailure)
        {
            return Result.Failure(ServicePersistenceErrorMapper.Map(saveResult.Error, service.Name, _logger));
        }

        return Result.Success();
    }
}
