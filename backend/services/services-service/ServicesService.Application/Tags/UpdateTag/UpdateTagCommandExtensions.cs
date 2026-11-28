namespace ServicesService.Application.Tags.UpdateTag;

public static class UpdateTagCommandExtensions
{
    public static DomainResult ApplyTo(this UpdateTagCommand command, Tag tag) =>
        tag.Update(command.Name, command.Color, command.Description);
}
