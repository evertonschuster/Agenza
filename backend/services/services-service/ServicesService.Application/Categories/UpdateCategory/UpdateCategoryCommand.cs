using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Categories.UpdateCategory;

public sealed record UpdateCategoryCommand(
    [Description("ID da categoria em formato UUID. Use o valor do campo id da categoria.")]
    Guid CategoryId,
    [Description("Nome final da categoria, obrigatório, com até 60 caracteres. Espaços nas extremidades são removidos. Não pode repetir o nome de outra categoria da empresa, ignorando maiúsculas e minúsculas.")]
    string Name) : ICommand<CategoryResponse>;
