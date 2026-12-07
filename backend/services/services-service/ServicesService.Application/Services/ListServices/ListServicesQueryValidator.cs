using Admin.SharedKernel;
using FluentValidation;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Services.ListServices;

public sealed class ListServicesQueryValidator : PagedQueryValidator<ListServicesQuery>
{
    public ListServicesQueryValidator()
    {
        RuleFor(query => query.Code)
            .GreaterThan(0)
            .WithErrorCode("Service.CodeInvalid")
            .WithMessage("O código deve ser um número inteiro positivo.")
            .When(query => query.Code.HasValue);

        RuleFor(query => query.Status)
            .IsInEnum()
            .WithErrorCode("Service.StatusInvalid")
            .WithMessage("A situação deve ser active, inactive ou all.")
            .When(query => query.Status.HasValue);

        RuleFor(query => query.Ids)
            .Must(ids => ids is null || ids.Distinct().Count() <= IdsFilter.MaxIds)
            .WithErrorCode(IdsFilter.TooManyCode)
            .WithMessage($"Informe no máximo {IdsFilter.MaxIds} identificadores.");
    }
}
