using System.ComponentModel;

namespace ServicesService.Application.Tags;

public sealed record TagSummary(
    [property: Description("ID da etiqueta em formato UUID, o mesmo de list_tags.")]
    Guid Id,
    [property: Description("Nome da etiqueta.")]
    string Name,
    [property: Description("Cor da etiqueta em hexadecimal.")]
    string Color)
{
    public static TagSummary FromTag(Tag tag) => new(tag.Id, tag.Name, tag.Color.Value);
}
