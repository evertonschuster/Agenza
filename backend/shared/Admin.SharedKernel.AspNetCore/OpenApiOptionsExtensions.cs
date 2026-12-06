using Microsoft.AspNetCore.Mvc.ModelBinding;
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

    // The query binder is case-insensitive, so only the published spelling changes; bodies already are camelCase.
    public static OpenApiOptions UseCamelCaseQueryParameters(this OpenApiOptions options)
    {
        options.AddOperationTransformer((operation, _, _) =>
        {
            foreach (var parameter in operation.Parameters?.OfType<OpenApiParameter>() ?? [])
            {
                if (parameter.In == ParameterLocation.Query && parameter.Name is { } name)
                {
                    parameter.Name = JsonNamingPolicy.CamelCase.ConvertName(name);
                }
            }

            return Task.CompletedTask;
        });

        options.AddSchemaTransformer((schema, context, _) =>
        {
            var type = Nullable.GetUnderlyingType(context.JsonTypeInfo.Type) ?? context.JsonTypeInfo.Type;
            if (context.ParameterDescription?.Source == BindingSource.Query && type.IsEnum)
            {
                schema.Enum = Enum.GetNames(type)
                    .Select(name => (JsonNode)JsonValue.Create(JsonNamingPolicy.CamelCase.ConvertName(name))!)
                    .ToList();
            }

            return Task.CompletedTask;
        });

        return options;
    }

    private static bool IsValueObject(Type type) => StringValueObjects.Is(type) || DateValueObjects.Is(type);
}
