using ServicesService.Application.Tags;

namespace ServicesService.Application.Services;

public sealed record ServiceResponse(
    Guid Id,
    int Code,
    string Name,
    string? Description,
    int DurationMinutes,
    int MinDurationMinutes,
    int MaxDurationMinutes,
    decimal Price,
    decimal MaxDiscountPercentage,
    Guid? CategoryId,
    string? CategoryName,
    IReadOnlyList<TagSummary> Tags,
    ServiceStatus Status,
    ServiceModality Modality,
    string? PatientInstructions,
    int? ReturnSuggestionDays)
{
    public static ServiceResponse FromService(Service service) =>
        new(
            service.Id,
            service.Code,
            service.Name,
            service.Description,
            service.DurationMinutes,
            service.MinDurationMinutes,
            service.MaxDurationMinutes,
            service.Price,
            service.MaxDiscountPercentage,
            service.CategoryId,
            service.Category?.Name,
            service.Tags.Select(TagSummary.FromTag).ToList(),
            service.Status,
            service.Modality,
            service.PatientInstructions,
            service.ReturnSuggestionDays);
}
