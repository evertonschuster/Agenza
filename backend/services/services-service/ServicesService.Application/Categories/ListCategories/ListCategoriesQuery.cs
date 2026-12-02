using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Categories.ListCategories;

public sealed record ListCategoriesQuery(
    [property: Description("Trecho do nome da categoria. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro. Limite de 254 caracteres após remover espaços nas extremidades.")]
    SearchText? Search = null) : PagedQuery, IQuery<PagedResult<CategoryResponse>>
{
    public CategoryListFilter ToFilter()
    {
        return new CategoryListFilter(Page, PageSize, Search?.Value);
    }
}
