using Admin.SharedKernel;
using FluentValidation;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Clients.ListClients;

public sealed class ListClientsQueryValidator : PagedQueryValidator<ListClientsQuery>
{
    public ListClientsQueryValidator()
    {
        RuleFor(query => query.BirthdayMonth)
            .InclusiveBetween(1, 12)
            .WithErrorCode("Client.BirthdayMonthInvalid")
            .WithMessage("O mês de aniversário deve ser entre 1 e 12.");

        RuleFor(query => query.Ids)
            .Must(ids => ids is null || ids.Distinct().Count() <= IdsFilter.MaxIds)
            .WithErrorCode(IdsFilter.TooManyCode)
            .WithMessage($"Informe no máximo {IdsFilter.MaxIds} identificadores.");
    }
}
