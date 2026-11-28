namespace ServicesService.Domain.Entities;

public sealed record ServiceData(
    string Name,
    string? Description,
    ServiceDuration Duration,
    ScheduleBuffer ScheduleBuffer,
    decimal Price,
    decimal MaxDiscountPercentage,
    Guid? CategoryId,
    ServiceModality Modality,
    string? PatientInstructions = null,
    int? ReturnSuggestionDays = null);
