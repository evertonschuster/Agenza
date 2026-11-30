using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.ListServices;

public sealed record ListServicesQuery(
    [property: Description("Trecho do nome do serviço, com até 254 caracteres. Ignora maiúsculas, minúsculas e espaços nas extremidades. Não busca por código. Ausente, null, vazio ou só espaços não filtra por nome.")]
    SearchText? Search = null,
    [property: Description("ID da categoria em formato UUID para filtrar os serviços. Use somente um ID conhecido; não há consulta de categorias nesta conexão. Omita ou envie null para qualquer categoria.")]
    Guid? CategoryId = null,
    [property: Description("ID de uma etiqueta em formato UUID para filtrar os serviços. Use um ID de list_tags. Omita ou envie null para qualquer etiqueta. Os filtros informados são combinados.")]
    Guid? TagId = null) : PagedQuery, IQuery<PagedResult<ServiceResponse>>
{
    public ServiceListFilter ToFilter()
    {
        return new ServiceListFilter(Page, PageSize, Search?.Value, CategoryId, TagId);
    }
}
