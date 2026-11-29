using System.Reflection;

namespace Admin.SharedKernel.EntityFrameworkCore;

// How a string value object lands in a column. Implement it once, in Infrastructure, and every entity that
// declares the value object gets the same length: the Domain never names a column.
public interface IStringValueObjectMapping<T>
    where T : class, IStringValueObject<T>
{
    int MaxLength { get; }
}

internal static class StringValueObjectMappings
{
    // The length of each mapped value object in the given assemblies. Two mappings for one value object would
    // make the column depend on scan order, so it is refused.
    public static IReadOnlyDictionary<Type, int> InAssemblies(IEnumerable<Assembly> assemblies)
    {
        var lengths = new Dictionary<Type, int>();

        foreach (var type in assemblies.Distinct().SelectMany(assembly => assembly.GetTypes()))
        {
            if (type.IsAbstract || type.IsInterface)
            {
                continue;
            }

            foreach (var contract in type.GetInterfaces().Where(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IStringValueObjectMapping<>)))
            {
                var valueObject = contract.GetGenericArguments()[0];

                if (!lengths.TryAdd(valueObject, LengthOf(type, contract)))
                {
                    throw new InvalidOperationException($"{valueObject.Name} has more than one IStringValueObjectMapping.");
                }
            }
        }

        return lengths;
    }

    private static int LengthOf(Type mappingType, Type contract)
    {
        var mapping = Activator.CreateInstance(mappingType, nonPublic: true)
            ?? throw new InvalidOperationException($"{mappingType.Name} must have a parameterless constructor.");

        return (int)contract.GetProperty("MaxLength")!.GetValue(mapping)!;
    }
}
