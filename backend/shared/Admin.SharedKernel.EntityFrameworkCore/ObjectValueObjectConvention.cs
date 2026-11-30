using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;

namespace Admin.SharedKernel.EntityFrameworkCore;

// An object value object has no setters EF could discover: its parts are the parameters of its Create, so
// each one becomes a column of the owner's row, with no per-entity configuration.
internal sealed class ObjectValueObjectConvention(
    IReadOnlyDictionary<Type, IReadOnlyDictionary<string, PartFacets>> mappings) : IComplexPropertyAddedConvention
{
    public void ProcessComplexPropertyAdded(
        IConventionComplexPropertyBuilder propertyBuilder, IConventionContext<IConventionComplexPropertyBuilder> context)
    {
        var valueObject = propertyBuilder.Metadata.ClrType;

        if (!ObjectValueObjects.Is(valueObject))
        {
            return;
        }

        var facets = mappings.GetValueOrDefault(valueObject);

        foreach (var part in ObjectValueObjects.PartsOf(valueObject))
        {
            var property = part.Property;

            var column = propertyBuilder.Metadata.ComplexType.Builder.Property(property);

            if (column is not null && facets?.GetValueOrDefault(property.Name) is { } facet)
            {
                column.HasMaxLength(facet.MaxLength);
                column.HasPrecision(facet.Precision);
                column.HasScale(facet.Scale);
            }
        }
    }
}
