using Admin.SharedKernel;
using FluentValidation;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Tags.ListTags;

public sealed class ListTagsQueryValidator : PagedQueryValidator<ListTagsQuery>
{
    public ListTagsQueryValidator()
    {
        RuleFor(query => query.Ids)
            .Must(ids => ids is null || ids.Distinct().Count() <= IdsFilter.MaxIds)
            .WithErrorCode(IdsFilter.TooManyCode)
            .WithMessage($"Informe no máximo {IdsFilter.MaxIds} identificadores.");
    }
}
