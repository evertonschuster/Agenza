using System.ComponentModel;
using Admin.SharedKernel;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Services.ListServices;

public sealed record ListServicesQuery(
    [property: Description("Busca do serviço, com até 254 caracteres. Um texto formado somente por dígitos que represente um inteiro positivo filtra somente pelo código exato; os demais textos buscam por trecho do nome, ignorando maiúsculas, minúsculas e espaços nas extremidades. `code` informado tem prioridade sobre `search`. Ausente, null, vazio ou só espaços não aplica busca.")]
    SearchText? Search = null,
    [property: Description("ID da categoria em formato UUID para filtrar os serviços. Use um ID de list_categories. Omita ou envie null para qualquer categoria.")]
    Guid? CategoryId = null,
    [property: Description("ID de uma etiqueta em formato UUID para filtrar os serviços. Use um ID de list_tags. Omita ou envie null para qualquer etiqueta. Os filtros informados são combinados.")]
    Guid? TagId = null,
    [property: Description("Situação do serviço: active (somente ativos), inactive (somente inativos) ou all (todos). Ausente ou null lista somente ativos.")]
    StatusFilter? Status = null,
    [property: Description("Código exato do serviço, como inteiro positivo. Quando informado, tem prioridade sobre `search`. Pode ser combinado com categoria, etiqueta e situação. Ausente ou null usa `search`, quando fornecido.")]
    int? Code = null,
    [property: Description("Identificadores dos serviços a retornar, repetindo o parâmetro (ids=...&ids=...). Ausente ou vazio não aplica filtro. Identificadores inexistentes são ignorados. Combina com os demais filtros, inclusive a situação, e com a paginação. Limite de 100 identificadores.")]
    IReadOnlyList<Guid>? Ids = null) : PagedQuery, IQuery<PagedResult<ServiceResponse>>
{
    public ServiceListFilter ToFilter()
    {
        var text = Search?.Value;
        var code = Code ?? Search?.ToPositiveIntOrNull();
        var status = Status.ToStatus();

        return new ServiceListFilter(Page, PageSize, text, CategoryId, TagId, code, status, Ids);
    }
}
