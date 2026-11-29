using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.UpdateService;

public sealed record UpdateServiceCommand(
    Guid ServiceId,
    string Name,
    string? Description,
    [property: Description("Duração do atendimento que o paciente vê: mínima, padrão e máxima, em minutos.")]
    ServiceDuration Duration,
    [property: Description("Preço do serviço e desconto máximo permitido, em reais e em porcentagem, com até 2 casas decimais. O desconto máximo ausente ou null significa sem desconto.")]
    Pricing Pricing,
    Guid? CategoryId,
    IReadOnlyList<Guid>? TagIds,
    ServiceModality Modality,
    [property: Description("Tempo de preparo antes e intervalo depois do atendimento, em minutos (0 a 120 cada). Bloqueiam a agenda do profissional e o paciente não os vê. Ausente ou null significa sem preparo e sem intervalo.")]
    ScheduleBuffer? ScheduleBuffer = null,
    [property: Description("Orientações ao paciente em texto simples, com até 1000 caracteres cada: antes (before) e depois (after) do procedimento. Ausente, null, vazio ou só espaços remove as orientações.")]
    PatientGuidance? PatientGuidance = null,
    [property: Description("Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null torna o serviço avulso, sem retorno sugerido.")]
    int? ReturnSuggestionDays = null) : ICommand<ServiceResponse>;
