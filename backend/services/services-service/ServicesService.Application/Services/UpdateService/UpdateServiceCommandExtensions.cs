namespace ServicesService.Application.Services.UpdateService;

public static class UpdateServiceCommandExtensions
{
    public static ServiceData ToData(this UpdateServiceCommand command, IReadOnlyCollection<Guid> tagIds)
    {
        return new ServiceData(
            Name: command.Name,
            Description: command.Description,
            Duration: command.Duration,
            ScheduleBuffer: command.ScheduleBuffer ?? ScheduleBuffer.None,
            Pricing: command.Pricing,
            CategoryId: command.CategoryId,
            Modality: command.Modality,
            PatientGuidance: command.PatientGuidance ?? PatientGuidance.None,
            ReturnSuggestionDays: command.ReturnSuggestionDays,
            TagIds: tagIds);
    }
}
