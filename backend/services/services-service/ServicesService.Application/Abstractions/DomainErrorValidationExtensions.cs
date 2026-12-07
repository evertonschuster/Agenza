using FluentValidation;

namespace ServicesService.Application.Abstractions;

public static class DomainErrorValidationExtensions
{
    public static IRuleBuilderOptions<T, TProperty> WithDomainError<T, TProperty>(this IRuleBuilderOptions<T, TProperty> rule, DomainError error)
    {
        return rule
            .WithErrorCode(error.Code)
            .WithMessage(error.Message);
    }
}
