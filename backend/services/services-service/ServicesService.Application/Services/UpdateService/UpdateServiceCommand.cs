using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.UpdateService;

public sealed record UpdateServiceCommand(
    Guid ServiceId,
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
    [property: Description("Orientações ao paciente sobre preparo e cuidados, em texto simples, com até 1000 caracteres. Ausente, null, vazio ou só espaços remove as orientações.")]
    string? PatientInstructions = null,
    [property: Description("Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null torna o serviço avulso, sem retorno sugerido.")]
    int? ReturnSuggestionDays = null) : ICommand<ServiceResponse>;
