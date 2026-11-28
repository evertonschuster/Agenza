using Microsoft.EntityFrameworkCore;

namespace Admin.SharedKernel.EntityFrameworkCore;

public static class ModelConfigurationBuilderExtensions
{
    // The shared value objects live in the kernel; the service's own live in its Domain, found through the
    // anchor type declared next to them (as AddValidatorsFromAssemblyContaining does).
    public static ModelConfigurationBuilder AddValueObjectConversions(
        this ModelConfigurationBuilder configurationBuilder, Type? valueObjectsAnchor = null)
    {
        foreach (var valueObject in StringValueObjects.InThisProject())
        {
            configurationBuilder.Properties(valueObject)
                .HaveConversion(typeof(StringValueObjectConverter<>).MakeGenericType(valueObject));
        }

        foreach (var valueObject in DateValueObjects.InThisProject())
        {
            configurationBuilder.Properties(valueObject)
                .HaveConversion(typeof(DateValueObjectConverter<>).MakeGenericType(valueObject));
        }

        if (valueObjectsAnchor is not null)
        {
            foreach (var valueObject in ObjectValueObjects.InAssembly(valueObjectsAnchor.Assembly))
            {
                configurationBuilder.ComplexProperties(valueObject);
            }
        }

        configurationBuilder.Conventions.Add(_ => new ObjectValueObjectConvention());

        return configurationBuilder;
    }
}
