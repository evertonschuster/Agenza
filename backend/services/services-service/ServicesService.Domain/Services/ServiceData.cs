namespace ServicesService.Domain.Services;

public sealed record ServiceData(
    string Name,
    string? Description,
    ServiceDuration Duration,
    BufferTime BufferTime,
    Pricing Pricing,
    Guid? CategoryId,
    ServiceModality Modality,
    PatientGuidance? PatientGuidance = null,
    int? ReturnSuggestionDays = null,
    IReadOnlyCollection<Guid>? TagIds = null);
