namespace ServicesService.Domain.Services;

public sealed record ServiceData(
    string Name,
    string? Description,
    ServiceDuration Duration,
    ScheduleBuffer ScheduleBuffer,
    Pricing Pricing,
    Guid? CategoryId,
    ServiceModality Modality,
    PatientGuidance? PatientGuidance = null,
    int? ReturnSuggestionDays = null,
    IReadOnlyCollection<Guid>? TagIds = null);
