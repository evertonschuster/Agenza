using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Admin.SharedKernel;

internal sealed class ObjectValueObjectJsonConverter<T> : JsonConverter<T>
    where T : class, IObjectValueObject<T>
{
    private const string NotAnObject = "Informe um objeto com os campos do valor.";
    private const string DuplicatedPart = "Informe cada campo do valor uma única vez.";

    private readonly MethodInfo _create = ObjectValueObjects.CreateOf(typeof(T));
    private readonly (ObjectPart Contract, string Name)[] _parts;
    private readonly Dictionary<string, int> _indexByName;

    public ObjectValueObjectJsonConverter(JsonSerializerOptions options)
    {
        _parts = ObjectValueObjects.PartsOf(typeof(T))
            .Select(part => (part, options.PropertyNamingPolicy?.ConvertName(part.Property.Name) ?? part.Property.Name))
            .ToArray();
        _indexByName = _parts.Select((part, index) => (part.Name, Index: index))
            .ToDictionary(part => part.Name, part => part.Index,
                options.PropertyNameCaseInsensitive ? StringComparer.OrdinalIgnoreCase : StringComparer.Ordinal);
    }

    public override T? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType != JsonTokenType.StartObject)
        {
            throw new JsonException(NotAnObject);
        }

        var arguments = new object?[_parts.Length];
        var seen = new bool[_parts.Length];
        for (var index = 0; index < _parts.Length; index++)
        {
            var parameter = _parts[index].Contract.Parameter;
            arguments[index] = parameter.HasDefaultValue ? parameter.DefaultValue : null;
        }

        while (reader.Read() && reader.TokenType == JsonTokenType.PropertyName)
        {
            var found = _indexByName.TryGetValue(reader.GetString()!, out var index);
            reader.Read();
            if (!found)
            {
                reader.Skip();
            }
            else if (seen[index])
            {
                throw new JsonException(DuplicatedPart);
            }
            else
            {
                seen[index] = true;
                var parameterType = _parts[index].Contract.Parameter.ParameterType;
                try
                {
                    arguments[index] = JsonSerializer.Deserialize(ref reader, parameterType, options);
                }
                catch (JsonException exception)
                {
                    // The nested read restarts at "$"; rethrowing lets the serializer prefix the owner's path.
                    throw new JsonException(Explain(parameterType, exception), exception);
                }
            }
        }

        // Invoke supplies default(T) for absent value-type arguments; factory exceptions stay unwrapped.
        var result = (ParseResult<T>)_create.Invoke(null, BindingFlags.DoNotWrapExceptions, null, arguments, null)!;
        return result.IsSuccess ? result.Value : throw new JsonException(result.Error);
    }

    public override void Write(Utf8JsonWriter writer, T value, JsonSerializerOptions options)
    {
        writer.WriteStartObject();
        foreach (var (contract, name) in _parts)
        {
            writer.WritePropertyName(name);
            var partValue = contract.Property.GetMethod!.Invoke(value, BindingFlags.DoNotWrapExceptions, null, null, null);
            JsonSerializer.Serialize(writer, partValue, contract.Property.PropertyType, options);
        }

        writer.WriteEndObject();
    }

    private static string Explain(Type parameterType, JsonException exception) =>
        Type.GetTypeCode(Nullable.GetUnderlyingType(parameterType) ?? parameterType) switch
        {
            TypeCode.Byte or TypeCode.SByte or TypeCode.Int16 or TypeCode.UInt16
                or TypeCode.Int32 or TypeCode.UInt32 or TypeCode.Int64 or TypeCode.UInt64 => "Informe um número inteiro.",
            TypeCode.Decimal or TypeCode.Double or TypeCode.Single => "Informe um número.",
            TypeCode.String => "Informe um texto.",
            TypeCode.Boolean => "Informe verdadeiro ou falso.",
            _ => exception.Message,
        };
}
