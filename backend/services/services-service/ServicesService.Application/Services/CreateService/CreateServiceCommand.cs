using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.CreateService;

public sealed record CreateServiceCommand(
    [property: Description("Nome do serviço, obrigatório, com até 80 caracteres. Espaços nas extremidades são removidos. Deve ser único na empresa, inclusive entre serviços inativos, sem diferenciar maiúsculas e minúsculas.")]
    string Name,
    [property: Description("Descrição do serviço em texto, com até 500 caracteres. Opcional: ausente, null, vazia ou só espaços cria o serviço sem descrição.")]
    string? Description,
    [property: Description("Duração do atendimento que o paciente vê, em minutos inteiros: minMinutes é a mínima (pelo menos 1), defaultMinutes é a padrão e maxMinutes é a máxima. Os três são obrigatórios e devem respeitar mínima <= padrão <= máxima. A máxima somada ao preparo e ao intervalo não pode ultrapassar 1440 minutos.")]
    ServiceDuration Duration,
    [property: Description("Precificação: price é o preço obrigatório em reais, de 0 a 99999999.99; maxDiscountPercentage é o desconto máximo permitido, de 0 a 100 por cento. Ambos aceitam até 2 casas decimais. Desconto ausente ou null significa sem desconto. Envie números JSON, sem símbolos de moeda.")]
    Pricing Pricing,
    [property: Description("ID da categoria em formato UUID. Opcional: use um ID de list_categories. Ausente ou null cria o serviço sem categoria. Um ID que não existe na empresa recusa a criação.")]
    Guid? CategoryId,
    [property: Description("IDs das etiquetas em formato UUID, sem repetição. Opcional: use os IDs de list_tags. Ausente, null ou [] cria o serviço sem etiquetas. Um ID que não existe na empresa recusa a criação.")]
    IReadOnlyList<Guid>? TagIds,
    [property: Description("Modalidades do serviço: attendsInPerson indica atendimento presencial e attendsOnline indica atendimento online. Informe ambos como booleanos JSON; ao menos um deve ser verdadeiro.")]
    ServiceModality Modality,
    [property: Description("Tempo bloqueado adicional na agenda do profissional, em minutos inteiros de 0 a 120 cada: beforeMinutes é o preparo antes e afterMinutes é o intervalo depois do atendimento. O paciente não os vê. Ausente ou null, ou subcampo ausente ou null, significa zero.")]
    ScheduleBuffer? ScheduleBuffer = null,
    [property: Description("Orientações ao paciente em texto simples, com até 1000 caracteres cada: before é a orientação antes e after é a orientação depois do procedimento. Ausente, null, vazio ou só espaços significa sem orientação.")]
    PatientGuidance? PatientGuidance = null,
    [property: Description("Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null significa serviço avulso, sem retorno sugerido.")]
    int? ReturnSuggestionDays = null) : ICommand<ServiceResponse>;
