using System.Linq.Expressions;
using System.Reflection;

namespace Admin.SharedKernel.EntityFrameworkCore;

// How an object value object lands in a column. Implement it once, in Infrastructure, and every entity that
// declares the value object gets the same facets: the Domain never names a column.
public interface IObjectValueObjectMapping<T>
    where T : class, IObjectValueObject<T>
{
    void Configure(ObjectValueObjectBuilder<T> builder);
}

public abstract class ObjectValueObjectBuilder
{
    private protected Dictionary<string, PartFacets> PartsByName { get; } = [];

    internal IReadOnlyDictionary<string, PartFacets> Parts => PartsByName;
}

public sealed class ObjectValueObjectBuilder<T> : ObjectValueObjectBuilder
    where T : class, IObjectValueObject<T>
{

    public ObjectValueObjectBuilder<T> HasMaxLength(Expression<Func<T, string?>> part, int maxLength)
    {
        var name = NameOf(part);
        PartsByName[name] = Of(name) with { MaxLength = maxLength };

        return this;
    }

    public ObjectValueObjectBuilder<T> HasPrecision(Expression<Func<T, decimal>> part, int precision, int scale)
    {
        var name = NameOf(part);
        PartsByName[name] = Of(name) with { Precision = precision, Scale = scale };

        return this;
    }

    private PartFacets Of(string name) => PartsByName.GetValueOrDefault(name) ?? new PartFacets();

    private static string NameOf(LambdaExpression part)
    {
        var name = (part.Body as MemberExpression)?.Member.Name
            ?? throw new ArgumentException($"Name a part of {typeof(T).Name} directly, as in v => v.Part.", nameof(part));

        if (!ObjectValueObjects.PartsOf(typeof(T)).Any(candidate => string.Equals(candidate.Name, name, StringComparison.OrdinalIgnoreCase)))
        {
            throw new ArgumentException($"{typeof(T).Name} has no part named '{name}'.", nameof(part));
        }

        return name;
    }
}

internal sealed record PartFacets
{
    public int? MaxLength { get; init; }
    public int? Precision { get; init; }
    public int? Scale { get; init; }
}

internal static class ObjectValueObjectMappings
{
    // The mappings of the given assemblies, by value object. Two mappings for one value object would make the
    // column depend on scan order, so it is refused.
    public static IReadOnlyDictionary<Type, IReadOnlyDictionary<string, PartFacets>> InAssemblies(IEnumerable<Assembly> assemblies)
    {
        var mappings = new Dictionary<Type, IReadOnlyDictionary<string, PartFacets>>();

        foreach (var type in assemblies.Distinct().SelectMany(assembly => assembly.GetTypes()))
        {
            if (type.IsAbstract || type.IsInterface)
            {
                continue;
            }

            foreach (var contract in type.GetInterfaces().Where(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IObjectValueObjectMapping<>)))
            {
                var valueObject = contract.GetGenericArguments()[0];

                if (mappings.ContainsKey(valueObject))
                {
                    throw new InvalidOperationException($"{valueObject.Name} has more than one IObjectValueObjectMapping.");
                }

                mappings[valueObject] = Configure(type, contract, valueObject);
            }
        }

        return mappings;
    }

    private static IReadOnlyDictionary<string, PartFacets> Configure(Type mappingType, Type contract, Type valueObject)
    {
        var mapping = Activator.CreateInstance(mappingType, nonPublic: true)
            ?? throw new InvalidOperationException($"{mappingType.Name} must have a parameterless constructor.");
        var builder = Activator.CreateInstance(typeof(ObjectValueObjectBuilder<>).MakeGenericType(valueObject))!;

        contract.GetMethod("Configure")!.Invoke(mapping, [builder]);

        return ((ObjectValueObjectBuilder)builder).Parts;
    }
}
