namespace ServicesService.Application.Services.UpdateService;

public static class UpdateServiceCommandExtensions
{
    public static DomainResult ApplyTo(this UpdateServiceCommand command, Service service)
    {
        var durationResult = DurationRange.Create(command.MinDurationMinutes, command.DurationMinutes, command.MaxDurationMinutes);
        if (durationResult.IsFailure)
        {
            return DomainResult.Failure(durationResult.Error);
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

        return service.Update(data);
    }
}
