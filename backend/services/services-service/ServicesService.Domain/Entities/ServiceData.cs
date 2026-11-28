namespace ServicesService.Domain.Entities;

public sealed record ServiceData(
    string Name,
    string? Description,
    DurationRange Duration,
    decimal Price,
    decimal MaxDiscountPercentage,
    Guid? CategoryId,
    ServiceModality Modality,
    string? PatientInstructions = null,
    int? ReturnSuggestionDays = null);
