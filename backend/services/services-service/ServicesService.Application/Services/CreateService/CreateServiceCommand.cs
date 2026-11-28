using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.CreateService;

public sealed record CreateServiceCommand(
    string Name,
    string? Description,
    int DurationMinutes,
    int MinDurationMinutes,
    int MaxDurationMinutes,
    decimal Price,
    decimal MaxDiscountPercentage,
    Guid? CategoryId,
    IReadOnlyList<Guid>? TagIds,
    ServiceModality Modality,
    [property: Description("Orientações ao paciente sobre preparo e cuidados, em texto simples, com até 1000 caracteres. Ausente, null, vazio ou só espaços significa sem orientações.")]
    string? PatientInstructions = null,
    [property: Description("Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null significa serviço avulso, sem retorno sugerido.")]
    int? ReturnSuggestionDays = null) : ICommand<ServiceResponse>;
