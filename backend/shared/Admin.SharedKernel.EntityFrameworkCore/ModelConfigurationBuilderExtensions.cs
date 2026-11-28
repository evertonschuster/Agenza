using System.Reflection;
using Microsoft.EntityFrameworkCore;

namespace Admin.SharedKernel.EntityFrameworkCore;

public static class ModelConfigurationBuilderExtensions
{
    // The shared value objects live in the kernel; the service's own live in its Domain, found through the
    // anchor type declared next to them (as AddValidatorsFromAssemblyContaining does).
    public static ModelConfigurationBuilder AddValueObjectConversions(
        this ModelConfigurationBuilder configurationBuilder, Type? valueObjectsAnchor = null)
    {
        Assembly[] assemblies = valueObjectsAnchor is null
            ? [typeof(StringValueObjects).Assembly]
            : [typeof(StringValueObjects).Assembly, valueObjectsAnchor.Assembly];

        foreach (var valueObject in assemblies.SelectMany(StringValueObjects.InAssembly))
        {
            configurationBuilder.Properties(valueObject)
                .HaveConversion(typeof(StringValueObjectConverter<>).MakeGenericType(valueObject));
        }

        foreach (var valueObject in assemblies.SelectMany(DateValueObjects.InAssembly))
        {
            configurationBuilder.Properties(valueObject)
                .HaveConversion(typeof(DateValueObjectConverter<>).MakeGenericType(valueObject));
        }

        foreach (var valueObject in assemblies.SelectMany(ObjectValueObjects.InAssembly))
        {
            configurationBuilder.ComplexProperties(valueObject);
        }

        configurationBuilder.Conventions.Add(_ => new ObjectValueObjectConvention());

        return configurationBuilder;
    }
}
