using Admin.SharedKernel;
using FluentValidation;

namespace ServicesService.Application.Services.ListServices;

public sealed class ListServicesQueryValidator : PagedQueryValidator<ListServicesQuery>
{
    public ListServicesQueryValidator()
    {
        RuleFor(query => query.Status)
            .IsInEnum()
            .WithErrorCode("Service.StatusInvalid")
            .WithMessage("A situação deve ser active, inactive ou all.")
            .When(query => query.Status.HasValue);
    }
}
