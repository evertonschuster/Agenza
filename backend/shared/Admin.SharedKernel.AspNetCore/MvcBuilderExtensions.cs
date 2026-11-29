using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.Extensions.DependencyInjection;

namespace Admin.SharedKernel.AspNetCore;

public static class MvcBuilderExtensions
{
    private const string InvalidValue = "Valor inválido.";

    public static IMvcBuilder AddWireFormat(this IMvcBuilder builder)
    {
        builder.Services.AddOptions<JsonOptions>()
            .Configure<TimeProvider>((options, timeProvider) =>
                options.JsonSerializerOptions
                    .AddValueObjectConverters(timeProvider)
                    .AddEnumNameConverter());

        builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.AddEnumNameConverter());

        builder.AddMvcOptions(options =>
        {
            options.ModelBinderProviders.Insert(0, new StringValueObjectModelBinderProvider());
            options.ModelBinderProviders.Insert(1, new EnumNameModelBinderProvider());

            var messages = options.ModelBindingMessageProvider;
            messages.SetAttemptedValueIsInvalidAccessor((_, _) => InvalidValue);
            messages.SetNonPropertyAttemptedValueIsInvalidAccessor(_ => InvalidValue);
            messages.SetUnknownValueIsInvalidAccessor(_ => InvalidValue);
            messages.SetNonPropertyUnknownValueIsInvalidAccessor(() => InvalidValue);
            messages.SetValueIsInvalidAccessor(_ => InvalidValue);
            messages.SetValueMustNotBeNullAccessor(_ => InvalidValue);
            messages.SetValueMustBeANumberAccessor(_ => "Informe um número.");
            messages.SetNonPropertyValueMustBeANumberAccessor(() => "Informe um número.");
            messages.SetMissingRequestBodyRequiredValueAccessor(() => "O corpo da requisição é obrigatório.");
        });

        return builder;
    }

    public static IMvcBuilder AddModelStateProblemDetails(this IMvcBuilder builder)
    {
        return builder.ConfigureApiBehaviorOptions(options =>
        {
            options.InvalidModelStateResponseFactory = context =>
            {
                var bodyParameters = context.ActionDescriptor.Parameters
                    .Where(parameter => parameter.BindingInfo?.BindingSource == BindingSource.Body)
                    .Select(parameter => parameter.Name)
                    .ToList();
                var error = ModelStateErrorMapper.ToError(context.ModelState, bodyParameters);
                var problem = ApiProblemDetailsFactory.CreateValidationProblem(error, context.HttpContext);

                return new ObjectResult(problem) { StatusCode = StatusCodes.Status400BadRequest };
            };
        });
    }
}
