using Admin.SharedKernel;
using FluentValidation;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Categories.ListCategories;

public sealed class ListCategoriesQueryValidator : PagedQueryValidator<ListCategoriesQuery>
{
    public ListCategoriesQueryValidator()
    {
        RuleFor(query => query.Ids)
            .Must(ids => ids is null || ids.Distinct().Count() <= IdsFilter.MaxIds)
            .WithErrorCode(IdsFilter.TooManyCode)
            .WithMessage($"Informe no máximo {IdsFilter.MaxIds} identificadores.");
    }
}
