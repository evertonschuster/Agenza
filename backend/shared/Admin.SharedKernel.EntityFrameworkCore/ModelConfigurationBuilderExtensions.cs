using System.Reflection;
using Microsoft.EntityFrameworkCore;

namespace Admin.SharedKernel.EntityFrameworkCore;

public static class ModelConfigurationBuilderExtensions
{
    // The shared value objects live in the kernel; the service's own live in its Domain, found through the
    // anchor type declared next to them (as AddValidatorsFromAssemblyContaining does).
    // The value objects' mappings are found beside the kernel's own and in the assembly of mappingsAnchor, which
    // is the Infrastructure of the service (the mapping of each of its value objects lives there).
    public static ModelConfigurationBuilder AddValueObjectConversions(
        this ModelConfigurationBuilder configurationBuilder, Type? valueObjectsAnchor = null, Type? mappingsAnchor = null)
    {
        Assembly[] assemblies = valueObjectsAnchor is null
            ? [typeof(StringValueObjects).Assembly]
            : [typeof(StringValueObjects).Assembly, valueObjectsAnchor.Assembly];

        Assembly[] mappingAssemblies = mappingsAnchor is null
            ? [typeof(ObjectValueObjectMappings).Assembly]
            : [typeof(ObjectValueObjectMappings).Assembly, mappingsAnchor.Assembly];
        var lengths = StringValueObjectMappings.InAssemblies(mappingAssemblies);

        foreach (var valueObject in assemblies.SelectMany(StringValueObjects.InAssembly))
        {
            var property = configurationBuilder.Properties(valueObject)
                .HaveConversion(typeof(StringValueObjectConverter<>).MakeGenericType(valueObject));

            if (lengths.TryGetValue(valueObject, out var maxLength))
            {
                property.HaveMaxLength(maxLength);
            }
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

        var mappings = ObjectValueObjectMappings.InAssemblies(mappingAssemblies);

        configurationBuilder.Conventions.Add(_ => new ObjectValueObjectConvention(mappings));

        return configurationBuilder;
    }
}
