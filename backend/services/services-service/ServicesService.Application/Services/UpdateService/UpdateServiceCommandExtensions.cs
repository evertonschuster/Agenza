namespace ServicesService.Application.Services.UpdateService;

public static class UpdateServiceCommandExtensions
{
    public static DomainResult ApplyTo(this UpdateServiceCommand command, Service service)
    {
        var data = new ServiceData(
            Name: command.Name,
            Description: command.Description,
            Duration: command.Duration,
            ScheduleBuffer: command.ScheduleBuffer ?? ScheduleBuffer.None,
            Price: command.Price,
            MaxDiscountPercentage: command.MaxDiscountPercentage,
            CategoryId: command.CategoryId,
            Modality: command.Modality,
            PatientInstructions: command.PatientInstructions,
            ReturnSuggestionDays: command.ReturnSuggestionDays);

        return service.Update(data);
    }
}
