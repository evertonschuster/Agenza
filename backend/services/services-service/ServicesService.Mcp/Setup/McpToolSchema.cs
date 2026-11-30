using System.ComponentModel;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization.Metadata;
using Admin.SharedKernel.ValueObjects;
using Microsoft.Extensions.AI;
using ModelContextProtocol.Server;

namespace ServicesService.Mcp.Setup;

internal static class McpToolSchema
{
    public static void Configure(McpServerTool tool, JsonSerializerOptions serializerOptions)
    {
        if (tool.Metadata.OfType<MethodInfo>().FirstOrDefault() is not { } method)
        {
            return;
        }

        var parameters = tool.ProtocolTool.InputSchema.GetProperty("properties");
        var schemaOptions = new AIJsonSchemaCreateOptions
        {
            TransformSchemaNode = (context, schema) => Transform(context, schema, serializerOptions, output: false),
            IncludeParameter = parameter => parameter.Name is { } name && parameters.TryGetProperty(name, out _),
        };
        var inputSchema = JsonNode.Parse(AIJsonUtilities.CreateFunctionJsonSchema(method,
            serializerOptions: serializerOptions, inferenceOptions: schemaOptions).GetRawText())!;
        MapParameters(method, inputSchema, serializerOptions);
        tool.ProtocolTool.InputSchema = JsonSerializer.SerializeToElement(inputSchema);
        if (method.GetCustomAttribute<McpServerToolAttribute>()?.OutputSchemaType is { } outputType)
        {
            tool.ProtocolTool.OutputSchema = AIJsonUtilities.CreateJsonSchema(outputType,
                serializerOptions: serializerOptions, inferenceOptions: new AIJsonSchemaCreateOptions
                {
                    TransformSchemaNode = (context, schema) => Transform(context, schema, serializerOptions, output: true),
                });
        }
    }

    private static JsonNode Transform(AIJsonSchemaCreateContext context, JsonNode schema, JsonSerializerOptions options, bool output,
        NullabilityInfo? declaredNullability = null)
    {
        var type = context.TypeInfo.Type;
        MapProperties(context.TypeInfo, schema, options, output);
        MapCollection(context, schema, options, output, declaredNullability);
        if (!IsValueObject(type))
        {
            return schema;
        }

        var nullable = declaredNullability is not null
            ? declaredNullability.ReadState != NullabilityState.NotNull
            : context.PropertyInfo?.IsGetNullable
                ?? (context.ParameterAttributeProvider is ParameterInfo parameter
                ? new NullabilityInfoContext().Create(parameter).ReadState != NullabilityState.NotNull
                : false);
        return ValueObjectSchema(type, nullable, schema, options, output);
    }

    private static void MapParameters(MethodInfo method, JsonNode schema, JsonSerializerOptions options)
    {
        var properties = schema["properties"]!.AsObject();
        foreach (var parameter in method.GetParameters())
        {
            if (parameter.Name is not { } name || !IsValueObject(parameter.ParameterType)
                || !properties.TryGetPropertyValue(name, out var parameterSchema))
            {
                continue;
            }

            var nullable = new NullabilityInfoContext().Create(parameter).ReadState != NullabilityState.NotNull;
            properties[name] = ValueObjectSchema(parameter.ParameterType, nullable, parameterSchema, options, output: false);
        }
    }

    private static void MapProperties(JsonTypeInfo typeInfo, JsonNode schema, JsonSerializerOptions options, bool output)
    {
        if (schema is not JsonObject objectSchema || objectSchema["properties"] is not JsonObject properties)
        {
            return;
        }

        // The exporter can skip callbacks for unconstrained converter schemas; the parent still has their metadata.
        foreach (var property in typeInfo.Properties)
        {
            // Omitted nullable constructor arguments bind as null, despite the exporter's required list.
            if (!output && !options.RespectRequiredConstructorParameters && property.IsSetNullable && !property.IsRequired
                && objectSchema["required"] is JsonArray required
                && required.FirstOrDefault(item => item?.GetValue<string>() == property.Name) is { } entry)
            {
                required.Remove(entry);
            }

            if (!properties.TryGetPropertyValue(property.Name, out var propertySchema))
            {
                continue;
            }

            var mappedProperty = IsValueObject(property.PropertyType)
                ? ValueObjectSchema(property.PropertyType, property.IsGetNullable, propertySchema, options, output)
                : propertySchema as JsonObject;
            if (mappedProperty is null)
            {
                continue;
            }

            if (property.AttributeProvider?.GetCustomAttributes(typeof(DescriptionAttribute), true).FirstOrDefault() is DescriptionAttribute description)
            {
                mappedProperty["description"] = description.Description;
            }

            if (property.AttributeProvider?.GetCustomAttributes(typeof(DefaultValueAttribute), true).FirstOrDefault() is DefaultValueAttribute defaultValue)
            {
                mappedProperty["default"] = JsonSerializer.SerializeToNode(defaultValue.Value, typeInfo.Options);
            }

            properties[property.Name] = mappedProperty;
        }
    }

    private static void MapCollection(AIJsonSchemaCreateContext context, JsonNode schema, JsonSerializerOptions options, bool output,
        NullabilityInfo? declaredNullability)
    {
        if (context.TypeInfo.ElementType is not { } elementType || !IsValueObject(elementType) || schema is not JsonObject collectionSchema)
        {
            return;
        }

        var nullability = declaredNullability ?? (context.PropertyAttributeProvider switch
        {
            PropertyInfo property => new NullabilityInfoContext().Create(property),
            FieldInfo field => new NullabilityInfoContext().Create(field),
            _ => context.ParameterAttributeProvider is ParameterInfo parameter ? new NullabilityInfoContext().Create(parameter) : null,
        });
        var elementNullable = (nullability?.ElementType ?? nullability?.GenericTypeArguments.LastOrDefault())?.ReadState != NullabilityState.NotNull;
        var keyword = context.TypeInfo.Kind == JsonTypeInfoKind.Dictionary ? "additionalProperties" : "items";
        collectionSchema[keyword] = ValueObjectSchema(elementType, elementNullable, collectionSchema[keyword], options, output);
    }

    private static bool IsValueObject(Type type) => StringValueObjects.Is(type) || DateValueObjects.Is(type) || ObjectValueObjects.Is(type);

    private static JsonObject ValueObjectSchema(Type type, bool nullable, JsonNode? schema, JsonSerializerOptions options, bool output)
    {
        var mapped = schema as JsonObject ?? new JsonObject();
        if (ObjectValueObjects.Is(type))
        {
            MapObject(type, mapped, options, output);
            mapped["type"] = nullable ? new JsonArray("object", "null") : JsonValue.Create("object");
            return mapped;
        }

        mapped["type"] = nullable ? new JsonArray("string", "null") : JsonValue.Create("string");
        if (DateValueObjects.Is(type))
        {
            mapped["format"] = "date";
        }

        return mapped;
    }

    private static void MapObject(Type type, JsonObject schema, JsonSerializerOptions options, bool output)
    {
        var properties = new JsonObject();
        var required = new JsonArray();
        var nullability = new NullabilityInfoContext();
        foreach (var contract in ObjectValueObjects.PartsOf(type))
        {
            var parameter = contract.Parameter;
            var property = contract.Property;
            var name = options.PropertyNamingPolicy?.ConvertName(property.Name) ?? property.Name;
            var partType = output ? property.PropertyType : parameter.ParameterType;
            var declaredNullability = output ? nullability.Create(property) : nullability.Create(parameter);
            var description = property.GetCustomAttribute<DescriptionAttribute>()?.Description
                ?? parameter.GetCustomAttribute<DescriptionAttribute>()?.Description;
            var part = JsonNode.Parse(AIJsonUtilities.CreateJsonSchema(partType,
                description: description,
                hasDefaultValue: !output && parameter.HasDefaultValue,
                defaultValue: !output && parameter.HasDefaultValue ? parameter.DefaultValue : null,
                serializerOptions: options,
                inferenceOptions: new AIJsonSchemaCreateOptions
                {
                    TransformSchemaNode = (context, node) => Transform(context, node, options, output,
                        CollectionNullability(context.Path, declaredNullability)),
                }).GetRawText())!.AsObject();

            var nullable = declaredNullability.ReadState != NullabilityState.NotNull;
            if (part["type"] is JsonValue kind && kind.TryGetValue<string>(out var kindName) && nullable)
            {
                part["type"] = new JsonArray(kindName, "null");
            }
            else if (part["type"] is JsonArray kinds && !nullable)
            {
                if (kinds.FirstOrDefault(item => item?.GetValue<string>() == "null") is { } nullKind)
                {
                    kinds.Remove(nullKind);
                }

                if (kinds.Count == 1)
                {
                    part["type"] = kinds[0]!.DeepClone();
                }
            }

            properties[name] = part;
            if (output || !parameter.HasDefaultValue)
            {
                required.Add(name);
            }
        }

        schema["properties"] = properties;
        schema["required"] = required;
    }

    private static NullabilityInfo? CollectionNullability(ReadOnlySpan<string> path, NullabilityInfo declaration)
    {
        NullabilityInfo? current = declaration;
        foreach (var segment in path)
        {
            current = segment switch
            {
                "items" => current?.ElementType ?? current?.GenericTypeArguments.FirstOrDefault(),
                "additionalProperties" => current?.GenericTypeArguments.LastOrDefault(),
                _ => null,
            };
        }

        return current;
    }
}
