using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Categories.GetCategoryById;

public sealed record GetCategoryByIdQuery(
    [property: Description("ID da categoria em formato UUID. Use o valor do campo id da categoria.")]
    Guid CategoryId) : IQuery<CategoryResponse>;
