using System.ComponentModel;
using ServicesService.Application.Tags;

namespace ServicesService.Application.Services;

public sealed record ServiceResponse(
    [property: Description("ID do serviço em formato UUID. É o identificador para consultar, editar, desativar e reativar; não use o código.")]
    Guid Id,
    [property: Description("Código numérico do serviço na empresa, só para exibição e conferência. Não é aceito como identificador nas ferramentas.")]
    int Code,
    [property: Description("Nome do serviço, com até 80 caracteres.")]
    string Name,
    [property: Description("Descrição do serviço, com até 500 caracteres. Null quando não há descrição.")]
    string? Description,
    [property: Description("Duração do atendimento que o paciente vê, em minutos: minMinutes, defaultMinutes e maxMinutes.")]
    ServiceDuration Duration,
    [property: Description("Tempo bloqueado na agenda do profissional, em minutos: beforeMinutes é o preparo antes e afterMinutes é o intervalo depois. O paciente não os vê. Zero quando não há.")]
    ScheduleBuffer ScheduleBuffer,
    [property: Description("Preço em reais (price) e desconto máximo permitido em porcentagem (maxDiscountPercentage). Desconto zero significa sem desconto.")]
    Pricing Pricing,
    [property: Description("ID da categoria do serviço em formato UUID. Null quando o serviço não tem categoria. O nome está em categoryName.")]
    Guid? CategoryId,
    [property: Description("Nome da categoria do serviço. Null quando o serviço não tem categoria.")]
    string? CategoryName,
    [property: Description("Etiquetas do serviço, ordenadas por nome, cada uma com id, name e color. Lista vazia quando não há etiquetas.")]
    IReadOnlyList<TagSummary> Tags,
    [property: Description("Situação do serviço: active (disponível para agendamento) ou inactive (indisponível). Mude com deactivate_service e reactivate_service.")]
    ServiceStatus Status,
    [property: Description("Modalidades de atendimento: attendsInPerson (presencial) e attendsOnline (online). Ao menos uma é verdadeira.")]
    ServiceModality Modality,
    [property: Description("Orientações ao paciente em texto simples: before é a orientação antes e after é a orientação depois do procedimento. Cada campo é null quando não há a orientação.")]
    PatientGuidance PatientGuidance,
    [property: Description("Em quantos dias após o atendimento o retorno é sugerido. Null significa serviço avulso, sem retorno sugerido.")]
    int? ReturnSuggestionDays)
{
    public static ServiceResponse FromService(Service service, Category? category, IReadOnlyCollection<Tag> tags)
    {
        var categoryName = category?.Name;
        var serviceTags = tags
            .OrderBy(tag => tag.Name)
            .ThenBy(tag => tag.Id)
            .Select(TagSummary.FromTag)
            .ToList();

        return new ServiceResponse(
            service.Id,
            service.Code,
            service.Name,
            service.Description,
            service.Duration,
            service.ScheduleBuffer,
            service.Pricing,
            service.CategoryId,
            categoryName,
            serviceTags,
            service.Status,
            service.Modality,
            service.PatientGuidance,
            service.ReturnSuggestionDays);
    }
}
