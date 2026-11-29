using ServicesService.Application.Tags;

namespace ServicesService.Application.Services;

public sealed record ServiceResponse(
    Guid Id,
    int Code,
    string Name,
    string? Description,
    ServiceDuration Duration,
    ScheduleBuffer ScheduleBuffer,
    Pricing Pricing,
    Guid? CategoryId,
    string? CategoryName,
    IReadOnlyList<TagSummary> Tags,
    ServiceStatus Status,
    ServiceModality Modality,
    PatientGuidance PatientGuidance,
    int? ReturnSuggestionDays)
{
    public static ServiceResponse FromService(Service service, Category? category, IReadOnlyCollection<Tag> tags)
    {
        var categoryName = category?.Name;
        var serviceTags = tags
            .OrderBy(tag => tag.Name)
            .ThenBy(tag => tag.Id)
            .Select(TagSummary.FromTag)
            .ToList();

        return new ServiceResponse(
            service.Id,
            service.Code,
            service.Name,
            service.Description,
            service.Duration,
            service.ScheduleBuffer,
            service.Pricing,
            service.CategoryId,
            categoryName,
            serviceTags,
            service.Status,
            service.Modality,
            service.PatientGuidance,
            service.ReturnSuggestionDays);
    }
}
