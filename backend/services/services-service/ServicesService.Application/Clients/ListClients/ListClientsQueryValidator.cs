using Admin.SharedKernel;
using FluentValidation;

namespace ServicesService.Application.Clients.ListClients;

public sealed class ListClientsQueryValidator : PagedQueryValidator<ListClientsQuery>
{
    public ListClientsQueryValidator()
    {
        RuleFor(query => query.BirthdayMonth)
            .InclusiveBetween(1, 12)
            .WithErrorCode("Client.BirthdayMonthInvalid")
            .WithMessage("O mês de aniversário deve ser entre 1 e 12.");
    }
}
