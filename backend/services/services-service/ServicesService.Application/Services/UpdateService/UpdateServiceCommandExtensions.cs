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
            Pricing: command.Pricing,
            CategoryId: command.CategoryId,
            Modality: command.Modality,
            PatientGuidance: command.PatientGuidance ?? PatientGuidance.None,
            ReturnSuggestionDays: command.ReturnSuggestionDays);

        return service.Update(data);
    }
}
