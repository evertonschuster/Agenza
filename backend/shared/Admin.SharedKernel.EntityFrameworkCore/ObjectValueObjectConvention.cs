using System.Reflection;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;

namespace Admin.SharedKernel.EntityFrameworkCore;

// An object value object has no setters EF could discover: its parts are the parameters of its Create, so
// each one becomes a column of the owner's row, with no per-entity configuration.
internal sealed class ObjectValueObjectConvention : IComplexPropertyAddedConvention
{
    public void ProcessComplexPropertyAdded(
        IConventionComplexPropertyBuilder propertyBuilder, IConventionContext<IConventionComplexPropertyBuilder> context)
    {
        var valueObject = propertyBuilder.Metadata.ClrType;

        if (!ObjectValueObjects.Is(valueObject))
        {
            return;
        }

        foreach (var partName in ObjectValueObjects.PartsOf(valueObject).Select(part => part.Name))
        {
            var property = valueObject.GetProperty(partName, BindingFlags.Public | BindingFlags.Instance | BindingFlags.IgnoreCase)
                ?? throw new InvalidOperationException(
                    $"{valueObject.Name} must expose a property named like its Create parameter '{partName}'.");

            propertyBuilder.Metadata.ComplexType.Builder.Property(property);
        }
    }
}
