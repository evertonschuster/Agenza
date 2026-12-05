using System.ComponentModel;
using Admin.SharedKernel;
using Microsoft.AspNetCore.Authorization;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Application.Services;
using ServicesService.Application.Services.CreateService;
using ServicesService.Application.Services.DeactivateService;
using ServicesService.Application.Services.GetServiceById;
using ServicesService.Application.Services.ListServices;
using ServicesService.Application.Services.ReactivateService;
using ServicesService.Application.Services.UpdateService;
using ServicesService.Mcp.Extensions;

namespace ServicesService.Mcp.Tools;

[Authorize]
[McpServerToolType]
public sealed class ServicesTools(IDispatcher dispatcher)
{
    [McpServerTool(
        Name = "list_services",
        Title = "Listar serviços",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(PagedResult<ServiceResponse>))]
    [Description(
        "Lista os serviços da empresa autenticada, com busca opcional por trecho do nome ou código exato, filtros de código, categoria, etiqueta e situação e paginação. " +
        "A busca ignora maiúsculas e minúsculas; quando o texto representa um inteiro positivo formado somente por dígitos, busca pelo código exato ou pelo trecho do nome. " +
        "Se souber o código, prefira o campo code, um inteiro positivo que restringe ao código exato. Se informar search e code, o serviço precisa corresponder aos dois filtros. " +
        "Os filtros informados são combinados. Sem situação, retorna somente ativos; use inactive para inativos ou all para todos. " +
        "Os serviços são ordenados por nome e, em caso de empate, por ID. " +
        "Cada item traz o cadastro completo, incluindo ID, código, situação, duração, preço, modalidade, categoria e etiquetas. " +
        "Retorna os itens, o total correspondente aos filtros, a página e o tamanho da página. " +
        "Sem parâmetros, usa a página 1 com 20 itens; o máximo é 100 itens por página. " +
        "Uma busca sem correspondência ou uma página além dos resultados retorna lista vazia. " +
        "Use o campo id do serviço para consultar ou editar; o código não substitui o ID. " +
        "Não informe usuário ou empresa como entrada.")]
    public async Task<CallToolResult> ListServices(
        [Description("Filtros opcionais de busca, código exato em code, categoria, etiqueta, situação e paginação. Omita para listar somente ativos com a paginação padrão.")]
        ListServicesQuery? query = null,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Query(query ?? new ListServicesQuery(), cancellationToken);
        return result.ToToolResult();
    }

    [McpServerTool(
        Name = "get_service_by_id",
        Title = "Consultar serviço por ID",
        ReadOnly = true,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(ServiceResponse))]
    [Description(
        "Consulta um serviço ativo ou inativo da empresa autenticada pelo ID e retorna o cadastro completo: " +
        "ID, código, nome, descrição, duração, preparo e intervalo, preço e desconto máximo, categoria, etiquetas, " +
        "situação, modalidade, orientações ao paciente e retorno sugerido. " +
        "Use o campo id retornado por list_services ou create_service, não o código. " +
        "Se você só tiver o nome, procure com list_services; se houver mais de um resultado possível, esclareça qual serviço o usuário deseja. " +
        "Um ID que não existe na empresa retorna não encontrado.")]
    public async Task<CallToolResult> GetServiceById(
        [Description("Identificador do serviço a consultar.")]
        GetServiceByIdQuery query,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Query(query, cancellationToken);
        return result.ToToolResult();
    }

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
        "use list_categories para obter o ID. " +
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

    [McpServerTool(
        Name = "update_service",
        Title = "Editar serviço",
        ReadOnly = false,
        Destructive = true,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(ServiceResponse))]
    [Description(
        "Edita um serviço ativo ou inativo da empresa autenticada e retorna o cadastro salvo. " +
        "Antes de editar, consulte get_service_by_id e envie o serviceId e os valores finais de todos os campos editáveis, " +
        "repetindo os valores atuais dos campos que devem permanecer. Se só tiver o nome, comece com list_services. " +
        "Nome, duração, preço e modalidade são obrigatórios. A edição não é parcial: descrição e categoria omitidas ou null são removidas; " +
        "preparo e intervalo omitidos ou null voltam a zero; orientações omitidas ou null são removidas; " +
        "retorno sugerido omitido ou null é removido. No objeto pricing, desconto máximo omitido ou null volta a zero. " +
        "A exceção é tagIds: omitido ou null preserva as etiquetas atuais; [] remove todas; uma lista substitui todas pelas informadas. " +
        "Use os IDs de list_tags, sem repetição. A categoria deve ter um ID conhecido; use list_categories para obter o ID. " +
        "Aplicam-se os mesmos limites da criação: nome até 80 caracteres, descrição até 500, duração mínima de 1 minuto, " +
        "mínima <= padrão <= máxima e duração máxima somada ao preparo e ao intervalo até 1440 minutos. " +
        "Ao menos uma modalidade deve ser verdadeira. Categoria ou etiqueta não encontrada recusa a edição; " +
        "nome usado por outro serviço, inclusive inativo, retorna Service.DuplicateName. " +
        "ID, código e situação não são alterados. Não informe usuário ou empresa. " +
        "Um conflito Service.ConcurrentUpdate exige nova consulta e revisão dos valores antes de tentar novamente. " +
        "A consulta não reserva uma versão para a edição: alterações concluídas entre a consulta e esta chamada podem ser sobrescritas. " +
        "Após timeout ou perda da resposta, consulte o serviço antes de decidir por uma nova chamada.")]
    public async Task<CallToolResult> UpdateService(
        [Description("ID do serviço em serviceId e valores finais dos campos editáveis. Consulte o cadastro antes de montar o comando.")]
        UpdateServiceCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Send(command, cancellationToken);
        return result.ToToolResult();
    }

    [McpServerTool(
        Name = "deactivate_service",
        Title = "Desativar serviço",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(ServiceResponse))]
    [Description(
        "Desativa um serviço da empresa autenticada, mudando a situação para inactive, e retorna o cadastro completo atualizado. " +
        "Preserva o ID, o código e os demais dados do serviço. A operação é reversível por reactivate_service. " +
        "Use o campo id retornado por list_services ou get_service_by_id, não o código. " +
        "Se só tiver o nome, procure com list_services; se houver mais de um serviço possível, esclareça qual o usuário deseja. " +
        "Desativar um serviço que já está inativo não altera nada e retorna o cadastro atual. " +
        "Um ID inexistente, excluído ou de outra empresa retorna Service.NotFound. " +
        "Falha de gravação retorna conflito Service.SaveFailed; consulte novamente antes de tentar de novo. " +
        "Após timeout ou perda da resposta, consulte get_service_by_id para verificar a situação antes de repetir a chamada. " +
        "Não informe usuário, empresa ou outros campos do cadastro. Desative apenas quando o usuário pedir explicitamente.")]
    public async Task<CallToolResult> DeactivateService(
        [Description("Identificador do serviço a desativar. Informe somente serviceId em formato UUID.")]
        DeactivateServiceCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Send(command, cancellationToken);
        return result.ToToolResult();
    }

    [McpServerTool(
        Name = "reactivate_service",
        Title = "Reativar serviço",
        ReadOnly = false,
        Destructive = false,
        Idempotent = true,
        OpenWorld = false,
        UseStructuredContent = true,
        OutputSchemaType = typeof(ServiceResponse))]
    [Description(
        "Reativa um serviço da empresa autenticada, mudando a situação para active, e retorna o cadastro completo atualizado. " +
        "Preserva o ID, o código e os demais dados do serviço. A operação é reversível por deactivate_service. " +
        "Use o campo id retornado por list_services ou get_service_by_id, não o código. " +
        "Se só tiver o nome ou o código, procure com list_services usando status inactive ou all para incluir serviços inativos. " +
        "Se houver mais de um serviço possível, esclareça qual o usuário deseja. " +
        "Reativar um serviço que já está ativo não altera nada e retorna o cadastro atual. " +
        "Um ID inexistente, excluído ou de outra empresa retorna Service.NotFound. " +
        "Falha de gravação retorna conflito Service.SaveFailed; consulte novamente antes de tentar de novo. " +
        "Após timeout ou perda da resposta, consulte get_service_by_id para verificar a situação antes de repetir a chamada. " +
        "Não informe usuário, empresa ou outros campos do cadastro. Reative apenas quando o usuário pedir explicitamente.")]
    public async Task<CallToolResult> ReactivateService(
        [Description("Identificador do serviço a reativar. Informe somente serviceId em formato UUID.")]
        ReactivateServiceCommand command,
        CancellationToken cancellationToken = default)
    {
        var result = await dispatcher.Send(command, cancellationToken);
        return result.ToToolResult();
    }
}
