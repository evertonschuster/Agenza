using System.ComponentModel;
using Admin.SharedKernel;
using Microsoft.AspNetCore.Authorization;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Application.Services;
using ServicesService.Application.Services.CreateService;
using ServicesService.Mcp.Extensions;

namespace ServicesService.Mcp.Tools;

[Authorize]
[McpServerToolType]
public sealed class ServicesTools(IDispatcher dispatcher)
{
    [McpServerTool(
        Name = "create_service",
        Title = "Criar serviço",
        ReadOnly = false,
        Destructive = false,
        Idempotent = false,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(ServiceResponse))]
    [Description(
        "Cria um serviço na empresa autenticada e retorna o cadastro criado, com ID, código e situação ativa. " +
        "Informe nome (até 80 caracteres), duração mínima, padrão e máxima em minutos, preço em reais e modalidade. " +
        "A duração mínima deve ser de pelo menos 1 minuto, a padrão deve ficar entre a mínima e a máxima, " +
        "e a máxima somada ao preparo e ao intervalo não pode ultrapassar 1440 minutos. " +
        "Na modalidade, informe attendsInPerson e attendsOnline; ao menos um deve ser verdadeiro. " +
        "A descrição é opcional e tem até 500 caracteres. Omita os dados opcionais que não tiver, sem inventar valores. " +
        "Para etiquetas, use os IDs de list_tags, sem repetição. A categoria é opcional: use somente um ID conhecido; " +
        "ainda não há consulta de categorias por esta conexão. " +
        "Um nome já cadastrado na empresa, inclusive em serviço inativo, retorna conflito; a comparação ignora maiúsculas, " +
        "minúsculas e espaços nas extremidades. Categoria ou etiqueta não encontrada recusa a criação. " +
        "Esta ferramenta não é idempotente: não repita automaticamente a chamada após timeout ou perda da resposta. " +
        "Não informe usuário, empresa, ID, código ou situação como entrada.")]
    public async Task<CallToolResult> CreateService(
        [Description("Dados do serviço a criar. Duração, preço e modalidade são objetos com seus próprios campos.")]
        CreateServiceCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Send(command, cancellationToken);
        return result.ToToolResult();
    }
}
