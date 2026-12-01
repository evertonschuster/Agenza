using System.ComponentModel;

namespace ServicesService.Application.Categories;

public sealed record CategoryResponse(
    [property: Description("ID da categoria em formato UUID. Use como categoryId em create_service e update_service.")]
    Guid Id,
    [property: Description("Nome da categoria, com até 60 caracteres.")]
    string Name)
{
    public static CategoryResponse FromCategory(Category category) => new(category.Id, category.Name);
}
