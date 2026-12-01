using System.ComponentModel;
using Admin.SharedKernel;
using Microsoft.AspNetCore.Authorization;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Application.Categories;
using ServicesService.Application.Categories.CreateCategory;
using ServicesService.Application.Categories.GetCategoryById;
using ServicesService.Application.Categories.ListCategories;
using ServicesService.Application.Categories.UpdateCategory;
using ServicesService.Mcp.Extensions;

namespace ServicesService.Mcp.Tools;

[Authorize]
[McpServerToolType]
public sealed class CategoriesTools(IDispatcher dispatcher)
{
    // MCP structured content must be a JSON object, so the list the use case returns is wrapped.
    public sealed record CategoryListOutput(IReadOnlyList<CategoryResponse> Items);

    [McpServerTool(
        Name = "list_categories",
        Title = "Listar categorias",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(CategoryListOutput))]
    [Description(
        "Lista as categorias de serviços da empresa autenticada, com busca opcional por trecho do nome. " +
        "A busca ignora maiúsculas e minúsculas. Os resultados são ordenados por nome e não há paginação: " +
        "todas as categorias correspondentes são retornadas em items. " +
        "Uma busca sem correspondência retorna uma lista vazia. " +
        "Use o campo id de cada item como categoryId em create_service e update_service. " +
        "Não informe usuário ou empresa como entrada.")]
    public async Task<CallToolResult> ListCategories(
        [Description("Filtro opcional de busca por trecho do nome. Omita para listar todas as categorias.")]
        ListCategoriesQuery? query = null,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Query(query ?? new ListCategoriesQuery(), cancellationToken);
        if (result.IsFailure)
        {
            return result.Error.ToToolResult();
        }

        return Admin.SharedKernel.Result.Success(new CategoryListOutput(result.Value)).ToToolResult();
    }

    [McpServerTool(
        Name = "get_category_by_id",
        Title = "Consultar categoria por ID",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(CategoryResponse))]
    [Description(
        "Consulta uma categoria da empresa autenticada pelo ID e retorna seu ID e nome. " +
        "Use o ID retornado por list_categories ou create_category. Se você só tiver o nome, use list_categories. " +
        "Um ID que não existe na empresa retorna Category.NotFound.")]
    public async Task<CallToolResult> GetCategoryById(
        [Description("Identificador da categoria a consultar.")]
        GetCategoryByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Query(query, cancellationToken);
        return result.ToToolResult();
    }

    [McpServerTool(
        Name = "create_category",
        Title = "Criar categoria",
        ReadOnly = false,
        Destructive = false,
        Idempotent = false,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(CategoryResponse))]
    [Description(
        "Cria uma categoria de serviços na empresa autenticada e retorna o ID e o nome salvos. " +
        "Informe o nome, com até 60 caracteres; espaços nas extremidades são removidos. " +
        "Antes de criar, confira com list_categories se a categoria já existe. " +
        "Um nome já usado na empresa retorna conflito Category.DuplicateName; a comparação ignora maiúsculas e minúsculas. " +
        "Esta ferramenta não é idempotente: não repita automaticamente a chamada após timeout ou perda da resposta; " +
        "consulte list_categories antes. " +
        "Não informe usuário, empresa ou ID como entrada.")]
    public async Task<CallToolResult> CreateCategory(
        [Description("Dados da categoria a criar.")]
        CreateCategoryCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Send(command, cancellationToken);
        return result.ToToolResult();
    }

    [McpServerTool(
        Name = "update_category",
        Title = "Renomear categoria",
        ReadOnly = false,
        Destructive = true,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(CategoryResponse))]
    [Description(
        "Renomeia uma categoria da empresa autenticada e retorna o ID e o nome salvos. " +
        "Envie o categoryId e o novo nome final. Se só tiver o nome atual, comece com list_categories. " +
        "O nome tem até 60 caracteres; espaços nas extremidades são removidos. " +
        "Os serviços já vinculados continuam na categoria e passam a exibir o novo nome. " +
        "Um nome usado por outra categoria da empresa retorna conflito Category.DuplicateName; " +
        "um ID que não existe retorna Category.NotFound. " +
        "Após timeout ou perda da resposta, consulte get_category_by_id antes de decidir por uma nova chamada. " +
        "Não informe usuário ou empresa como entrada.")]
    public async Task<CallToolResult> UpdateCategory(
        [Description("ID da categoria em categoryId e o nome final.")]
        UpdateCategoryCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Send(command, cancellationToken);
        return result.ToToolResult();
    }
}
