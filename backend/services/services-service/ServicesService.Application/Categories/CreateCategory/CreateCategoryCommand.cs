using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Categories.CreateCategory;

public sealed record CreateCategoryCommand(
    [Description("Nome da categoria, obrigatório, com até 60 caracteres. Espaços nas extremidades são removidos. Não pode repetir o nome de outra categoria da empresa, ignorando maiúsculas e minúsculas.")]
    string Name) : ICommand<CategoryResponse>;
