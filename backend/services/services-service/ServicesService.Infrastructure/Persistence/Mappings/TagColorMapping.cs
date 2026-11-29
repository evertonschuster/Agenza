using Admin.SharedKernel.EntityFrameworkCore;

namespace ServicesService.Infrastructure.Persistence.Mappings;

internal sealed class TagColorMapping : IStringValueObjectMapping<TagColor>
{
    public int MaxLength => TagColor.Length;
}
