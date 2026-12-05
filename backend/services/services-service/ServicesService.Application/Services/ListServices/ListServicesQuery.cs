using System.ComponentModel;
using Admin.SharedKernel;
using ServicesService.Application.Common.Filtering;

namespace ServicesService.Application.Services.ListServices;

public sealed record ListServicesQuery(
    [property: Description("Trecho do nome ou código exato do serviço, com até 254 caracteres. Ignora maiúsculas, minúsculas e espaços nas extremidades. Um texto formado somente por dígitos que represente um inteiro positivo também busca pelo código exato, sem deixar de buscar no nome. Ausente, null, vazio ou só espaços não aplica busca.")]
    SearchText? Search = null,
    [property: Description("ID da categoria em formato UUID para filtrar os serviços. Use um ID de list_categories. Omita ou envie null para qualquer categoria.")]
    Guid? CategoryId = null,
    [property: Description("ID de uma etiqueta em formato UUID para filtrar os serviços. Use um ID de list_tags. Omita ou envie null para qualquer etiqueta. Os filtros informados são combinados.")]
    Guid? TagId = null,
    [property: Description("Situação do serviço: active (somente ativos), inactive (somente inativos) ou all (todos). Ausente ou null lista somente ativos.")]
    StatusFilter? Status = null,
    [property: Description("Código exato do serviço, como inteiro positivo. Opcional; ausente ou null não restringe por código. Pode ser combinado com Search, categoria, etiqueta e situação; todos os filtros informados precisam corresponder.")]
    int? Code = null) : PagedQuery, IQuery<PagedResult<ServiceResponse>>
{
    public ServiceListFilter ToFilter()
    {
        var text = Search?.Value;
        var status = Status.ToStatus();

        return new ServiceListFilter(Page, PageSize, text, CategoryId, TagId, Code, status);
    }
}
