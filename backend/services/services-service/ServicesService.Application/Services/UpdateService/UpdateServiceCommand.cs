using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.UpdateService;

public sealed record UpdateServiceCommand(
    [property: Description("ID do serviço em formato UUID. Use o campo id retornado por get_service_by_id ou list_services, não o código. Identifica o cadastro que será editado.")]
    Guid ServiceId,
    [property: Description("Nome final do serviço, obrigatório, com até 80 caracteres. Espaços nas extremidades são removidos. Deve ser único na empresa, inclusive entre serviços inativos, sem diferenciar maiúsculas e minúsculas.")]
    string Name,
    [property: Description("Descrição final do serviço em texto, com até 500 caracteres. Ausente, null, vazia ou só espaços remove a descrição atual.")]
    string? Description,
    [property: Description("Duração do atendimento que o paciente vê, em minutos inteiros: minMinutes é a mínima (pelo menos 1), defaultMinutes é a padrão e maxMinutes é a máxima. Os três são obrigatórios e devem respeitar mínima <= padrão <= máxima. A máxima somada ao preparo e ao intervalo não pode ultrapassar 1440 minutos.")]
    ServiceDuration Duration,
    [property: Description("Precificação final: price é o preço obrigatório em reais, de 0 a 99999999.99; maxDiscountPercentage é o desconto máximo permitido, de 0 a 100 por cento. Ambos aceitam até 2 casas decimais. Desconto ausente ou null volta a zero. Envie números JSON, sem símbolos de moeda.")]
    Pricing Pricing,
    [property: Description("ID da categoria final em formato UUID. Use somente um ID conhecido; não há consulta de categorias nesta conexão. Ausente ou null remove a categoria atual.")]
    Guid? CategoryId,
    [property: Description("IDs das etiquetas finais em formato UUID, sem repetição. Use os IDs de list_tags. Ausente ou null preserva as etiquetas atuais; [] remove todas; uma lista substitui todas pelas informadas.")]
    IReadOnlyList<Guid>? TagIds,
    [property: Description("Modalidades finais do serviço: attendsInPerson indica atendimento presencial e attendsOnline indica atendimento online. Informe ambos como booleanos JSON; ao menos um deve ser verdadeiro.")]
    ServiceModality Modality,
    [property: Description("Tempo bloqueado adicional na agenda do profissional, em minutos inteiros de 0 a 120 cada: beforeMinutes é o preparo antes e afterMinutes é o intervalo depois do atendimento. O paciente não os vê. Objeto ou subcampo ausente ou null volta a zero; para preservar, repita os valores atuais.")]
    ScheduleBuffer? ScheduleBuffer = null,
    [property: Description("Orientações finais ao paciente em texto simples: before é a orientação antes e after é a orientação depois do procedimento, com até 1000 caracteres cada. Objeto ausente ou null remove ambas; subcampo ausente, null, vazio ou só espaços remove a respectiva orientação. Para preservar, repita os textos atuais.")]
    PatientGuidance? PatientGuidance = null,
    [property: Description("Em quantos dias após o atendimento o retorno é sugerido, de 1 a 730. Ausente ou null torna o serviço avulso, sem retorno sugerido.")]
    int? ReturnSuggestionDays = null) : ICommand<ServiceResponse>;
