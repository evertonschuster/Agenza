using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Categories.ListCategories;

public sealed record ListCategoriesQuery(
    [property: Description("Trecho do nome da categoria. Ignora maiúsculas e minúsculas. Ausente, vazio ou somente espaços não aplica filtro.")]
    string? Search = null) : IQuery<IReadOnlyList<CategoryResponse>>;
