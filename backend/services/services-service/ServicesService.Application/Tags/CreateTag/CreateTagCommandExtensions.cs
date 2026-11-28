namespace ServicesService.Application.Tags.CreateTag;

public static class CreateTagCommandExtensions
{
    // TenantId is intentionally Guid.Empty - AuditableEntitySaveChangesInterceptor
    // assigns it on save.
    public static DomainResult<Tag> ToModel(this CreateTagCommand command) =>
        Tag.Create(Guid.CreateVersion7(), command.Name, command.Color, command.Description);
}
