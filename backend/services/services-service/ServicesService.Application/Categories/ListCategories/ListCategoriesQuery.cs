using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Categories.ListCategories;

public sealed record ListCategoriesQuery(
    [property: Description("Trecho do nome da categoria. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro. Limite de 254 caracteres após remover espaços nas extremidades.")]
    SearchText? Search = null,
    [property: Description("Identificadores das categorias a retornar, repetindo o parâmetro (ids=...&ids=...). Ausente ou vazio não aplica filtro. Identificadores inexistentes são ignorados. Combina com os demais filtros e com a paginação. Limite de 100 identificadores.")]
    IReadOnlyList<Guid>? Ids = null) : PagedQuery, IQuery<PagedResult<CategoryResponse>>
{
    public CategoryListFilter ToFilter()
    {
        return new CategoryListFilter(Page, PageSize, Search?.Value, Ids);
    }
}
