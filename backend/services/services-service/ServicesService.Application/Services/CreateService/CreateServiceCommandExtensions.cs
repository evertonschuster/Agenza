namespace ServicesService.Application.Services.CreateService;

public static class CreateServiceCommandExtensions
{
    // TenantId is intentionally Guid.Empty - AuditableEntitySaveChangesInterceptor
    // assigns it on save.
    public static DomainResult<Service> ToModel(this CreateServiceCommand command, int code, IReadOnlyCollection<Tag> tags)
    {
        var durationResult = DurationRange.Create(command.MinDurationMinutes, command.DurationMinutes, command.MaxDurationMinutes);
        if (durationResult.IsFailure)
        {
            return DomainResult.Failure<Service>(durationResult.Error);
        }

        var data = new ServiceData(
            Name: command.Name,
            Description: command.Description,
            Duration: durationResult.Value,
            Price: command.Price,
            MaxDiscountPercentage: command.MaxDiscountPercentage,
            CategoryId: command.CategoryId,
            Modality: command.Modality,
            PatientInstructions: command.PatientInstructions,
            ReturnSuggestionDays: command.ReturnSuggestionDays);

        var serviceResult = Service.Create(Guid.CreateVersion7(), code, data);

        if (serviceResult.IsFailure)
        {
            return serviceResult;
        }

        serviceResult.Value.SetTags(tags);

        return serviceResult;
    }
}
