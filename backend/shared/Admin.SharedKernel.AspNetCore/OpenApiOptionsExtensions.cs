using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Admin.SharedKernel.AspNetCore;

public static class OpenApiOptionsExtensions
{
    public static OpenApiOptions MapValueObjects(this OpenApiOptions options)
    {
        options.CreateSchemaReferenceId = typeInfo => IsValueObject(typeInfo.Type)
            ? null
            : OpenApiOptions.CreateDefaultSchemaReferenceId(typeInfo);

        options.AddSchemaTransformer((schema, context, _) =>
        {
            var valueObject = context.JsonTypeInfo.Type;
            var enumType = Nullable.GetUnderlyingType(valueObject) ?? valueObject;

            if (enumType.IsEnum)
            {
                schema.Enum = Enum.GetNames(enumType)
                    .Select(name => (JsonNode)JsonValue.Create(JsonNamingPolicy.CamelCase.ConvertName(name))!)
                    .ToList();
                return Task.CompletedTask;
            }

            if (ObjectValueObjects.Is(valueObject))
            {
                ObjectValueObjectSchema.Apply(schema, valueObject);
                return Task.CompletedTask;
            }

            if (!IsValueObject(valueObject))
            {
                return Task.CompletedTask;
            }

            var nullable = schema.Type is { } type && type.HasFlag(JsonSchemaType.Null);
            schema.Type = nullable ? JsonSchemaType.String | JsonSchemaType.Null : JsonSchemaType.String;
            schema.Properties = null;

            if (DateValueObjects.Is(valueObject))
            {
                schema.Format = "date";
            }

            return Task.CompletedTask;
        });

        return options;
    }

    private static bool IsValueObject(Type type) => StringValueObjects.Is(type) || DateValueObjects.Is(type);
}
