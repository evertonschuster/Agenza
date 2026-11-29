using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace Admin.SharedKernel.AspNetCore;

public static class ModelStateErrorMapper
{
    private const string ValidationFailed = "Validation.Failed";
    private const string ConversionFailure = "The JSON value could not be converted";
    private const string ParserPosition = "LineNumber:";
    private const string InvalidValue = "Valor inválido.";
    private const string InvalidJson = "O corpo da requisição não é um JSON válido.";
    private const string BodyRequired = "O corpo da requisição é obrigatório.";

    // bodyParameters are the names of the action's [FromBody] parameters: when the body fails to bind, MVC also reports
    // that parameter as required, which only repeats the real error.
    public static Error ToError(ModelStateDictionary modelState, IReadOnlyCollection<string>? bodyParameters = null)
    {
        var fieldErrors = new Dictionary<string, IReadOnlyList<FieldError>>();
        string? message = null;
        var bodyKeys = bodyParameters ?? [];
        var hasOtherErrors = modelState.Any(pair => pair.Value is { Errors.Count: > 0 } && !IsBodyParameter(pair.Key, bodyKeys));

        foreach (var (key, entry) in modelState)
        {
            if (entry is not { Errors.Count: > 0 })
            {
                continue;
            }

            if (IsBodyParameter(key, bodyKeys))
            {
                if (!hasOtherErrors)
                {
                    Add(fieldErrors, string.Empty, new FieldError(ValidationFailed, BodyRequired));
                    message ??= BodyRequired;
                }

                continue;
            }

            foreach (var modelError in entry.Errors)
            {
                var text = Explain(modelError.ErrorMessage);
                Add(fieldErrors, FieldOf(key, modelError.ErrorMessage), new FieldError(ValidationFailed, text));
                message ??= text;
            }
        }

        return Error.Validation(ValidationFailed, message ?? string.Empty, fieldErrors);
    }

    private static bool IsBodyParameter(string key, IReadOnlyCollection<string> bodyParameters) =>
        bodyParameters.Contains(key, StringComparer.OrdinalIgnoreCase);

    private static void Add(Dictionary<string, IReadOnlyList<FieldError>> fieldErrors, string field, FieldError fieldError)
    {
        if (fieldErrors.TryGetValue(field, out var existing))
        {
            fieldErrors[field] = [.. existing, fieldError];
            return;
        }

        fieldErrors[field] = [fieldError];
    }

    // The framework hands over a key and a text, with no code and no exception, so telling a syntax error from a field
    // error depends on the wording of its text.
    private static string FieldOf(string key, string text)
    {
        if (key.Length == 0 || key == "$" || IsSyntaxError(key, text))
        {
            return string.Empty;
        }

        if (key.StartsWith("$.", StringComparison.Ordinal))
        {
            return key[2..];
        }

        return key;
    }

    // The serializer appends the position to every message it writes itself and to none of ours, so that suffix is what
    // tells them apart: a framework text is replaced by a fixed one, the original never leaves the server.
    private static string Explain(string text)
    {
        if (!text.Contains(ParserPosition, StringComparison.Ordinal))
        {
            return text;
        }

        return text.StartsWith(ConversionFailure, StringComparison.Ordinal) ? InvalidValue : InvalidJson;
    }

    private static bool IsSyntaxError(string key, string text)
    {
        if (key[0] != '$')
        {
            return false;
        }

        if (text.StartsWith(ConversionFailure, StringComparison.Ordinal))
        {
            return false;
        }

        return text.Contains(ParserPosition, StringComparison.Ordinal);
    }
}
