namespace ServicesService.Application.Services.CreateService;

public static class CreateServiceCommandExtensions
{
    // TenantId is intentionally Guid.Empty - AuditableEntitySaveChangesInterceptor
    // assigns it on save.
    public static DomainResult<Service> ToModel(this CreateServiceCommand command, int code)
    {
        var data = new ServiceData(
            Name: command.Name,
            Description: command.Description,
            Duration: command.Duration,
            ScheduleBuffer: command.ScheduleBuffer ?? ScheduleBuffer.None,
            Pricing: command.Pricing,
            CategoryId: command.CategoryId,
            Modality: command.Modality,
            PatientGuidance: command.PatientGuidance ?? PatientGuidance.None,
            ReturnSuggestionDays: command.ReturnSuggestionDays,
            TagIds: command.TagIds);

        return Service.Create(Guid.CreateVersion7(), code, data);
    }
}
