using System.Reflection;
using System.Text.Json;
using System.Text.Json.Nodes;
using Admin.SharedKernel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Application.Services;
using ServicesService.Application.Services.GetServiceById;
using ServicesService.Application.Services.ListServices;
using ServicesService.Application.Services.UpdateService;
using ServicesService.Mcp.Setup;
using ServicesService.Mcp.Tools;
using Result = Admin.SharedKernel.Result;

namespace ServicesService.Tests.Mcp;

public sealed class ReadUpdateServiceToolTests : IDisposable
{
    private readonly IDispatcher _dispatcher = Substitute.For<IDispatcher>();
    private readonly ServiceProvider _provider;
    private readonly Dictionary<string, McpServerTool> _tools;
    private readonly Service _service = Service.Create(Guid.NewGuid(), 7, new ServiceData(
        "Consulta", null, ServiceDuration.Create(30, 50, 60).Value, ScheduleBuffer.None,
        Pricing.Create(150.50m).Value, null, ServiceModality.InPersonOnly)).Value;

    public ReadUpdateServiceToolTests()
    {
        _service.Inactivate();
        var services = new ServiceCollection();
        services.AddSingleton(_dispatcher);
        var options = services.AddMcpValueObjectInputs(TimeProvider.System);
        services.AddMcpServer().WithTools([typeof(ServicesTools)], options);
        _provider = services.BuildServiceProvider();
        _ = _provider.GetRequiredService<IOptions<McpServerOptions>>().Value;
        _tools = _provider.GetServices<McpServerTool>().ToDictionary(tool => tool.ProtocolTool.Name);

        var response = ServiceResponse.FromService(_service, null, []);
        _dispatcher.Query(Arg.Any<IQuery<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Success(response));
        _dispatcher.Query(Arg.Any<IQuery<PagedResult<ServiceResponse>>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Success(new PagedResult<ServiceResponse>([response], 1, 1, 20)));
        _dispatcher.Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Success(response));
    }

    public void Dispose() => _provider.Dispose();

    [Theory]
    [InlineData("list_services", "query", true, false)]
    [InlineData("get_service_by_id", "query", true, false)]
    [InlineData("update_service", "command", false, true)]
    public void Contrato_PublicaUmaEntradaAutenticadaComAnotacoesDaOperacao(
        string name, string argument, bool readOnly, bool destructive)
    {
        var tool = _tools[name].ProtocolTool;
        tool.Annotations!.ReadOnlyHint.Should().Be(readOnly);
        tool.Annotations.DestructiveHint.Should().Be(destructive);
        tool.Annotations.IdempotentHint.Should().BeTrue();
        tool.Annotations.OpenWorldHint.Should().BeFalse();
        tool.Title.Should().NotBeNullOrWhiteSpace();
        tool.Description.Should().NotBeNullOrWhiteSpace();

        typeof(ServicesTools).GetCustomAttribute<AuthorizeAttribute>().Should().NotBeNull();
        tool.InputSchema.GetProperty("properties").EnumerateObject().Select(property => property.Name)
            .Should().Equal(argument);
        Input(name, argument).GetProperty("properties").TryGetProperty("tenantId", out _).Should().BeFalse();
        foreach (var property in Input(name, argument).GetProperty("properties").EnumerateObject())
        {
            property.Value.GetProperty("description").GetString().Should().NotBeNullOrWhiteSpace(
                "o agente precisa conhecer o significado do campo {0} de {1}", property.Name, name);
        }
        tool.OutputSchema.Should().NotBeNull();
    }

    [Fact]
    public void Schema_PublicaIdObrigatorioEDadosEditaveisSemCodigoOuSituacao()
    {
        Required(Input("get_service_by_id", "query")).Should().Equal("serviceId");
        var update = Input("update_service", "command");
        Required(update).Should().BeEquivalentTo("serviceId", "name", "duration", "pricing", "modality");
        var properties = update.GetProperty("properties");
        properties.TryGetProperty("code", out _).Should().BeFalse();
        properties.TryGetProperty("status", out _).Should().BeFalse();
        properties.TryGetProperty("id", out _).Should().BeFalse();
        Required(properties.GetProperty("duration")).Should().BeEquivalentTo("minMinutes", "defaultMinutes", "maxMinutes");
        Required(properties.GetProperty("pricing")).Should().Equal("price");

        var query = Input("list_services", "query");
        Required(query).Should().BeEmpty();
        query.GetProperty("properties").GetProperty("page").GetProperty("default").GetInt32().Should().Be(1);
        query.GetProperty("properties").GetProperty("pageSize").GetProperty("default").GetInt32().Should().Be(20);
    }

    [Fact]
    public async Task Listagem_SemQuery_EncaminhaAPaginacaoPadraoERetornaAPaginaEstruturada()
    {
        var result = await Invoke("list_services");

        await _dispatcher.Received(1).Query(Arg.Is<IQuery<PagedResult<ServiceResponse>>>(query =>
                query is ListServicesQuery && ((ListServicesQuery)query).Page == 1
                && ((ListServicesQuery)query).PageSize == 20 && ((ListServicesQuery)query).Search == null),
            Arg.Any<CancellationToken>());
        result.IsError.Should().BeFalse();
        var content = result.StructuredContent!.Value;
        content.GetProperty("items")[0].GetProperty("status").GetString().Should().Be("inactive");
        content.GetProperty("totalCount").GetInt32().Should().Be(1);
        content.GetProperty("page").GetInt32().Should().Be(1);
        ((TextContentBlock)result.Content.Single()).Text.Should().Be(content.GetRawText());
    }

    [Fact]
    public async Task Listagem_EncaminhaBuscaNormalizadaEFiltrosDaQuery()
    {
        var categoryId = Guid.NewGuid();
        var tagId = Guid.NewGuid();
        var query = JsonSerializer.SerializeToNode(new { search = "  Consulta  ", categoryId, tagId, page = 2, pageSize = 5 });

        await Invoke("list_services", "query", query);

        await _dispatcher.Received(1).Query(Arg.Is<IQuery<PagedResult<ServiceResponse>>>(request =>
                request is ListServicesQuery && ((ListServicesQuery)request).Search!.Value == "consulta"
                && ((ListServicesQuery)request).CategoryId == categoryId && ((ListServicesQuery)request).TagId == tagId
                && ((ListServicesQuery)request).Page == 2 && ((ListServicesQuery)request).PageSize == 5),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Consulta_EncaminhaOIdERetornaVOsESituacaoNoFormatoCompartilhado()
    {
        var result = await Invoke("get_service_by_id", "query", JsonSerializer.SerializeToNode(new { serviceId = _service.Id }));

        await _dispatcher.Received(1).Query(Arg.Is<IQuery<ServiceResponse>>(query =>
                query is GetServiceByIdQuery && ((GetServiceByIdQuery)query).ServiceId == _service.Id),
            Arg.Any<CancellationToken>());
        var content = result.StructuredContent!.Value;
        content.GetProperty("id").GetGuid().Should().Be(_service.Id);
        content.GetProperty("status").GetString().Should().Be("inactive");
        content.GetProperty("duration").GetProperty("defaultMinutes").GetInt32().Should().Be(50);
        content.GetProperty("pricing").GetProperty("price").GetDecimal().Should().Be(150.50m);
        content.GetProperty("pricing").TryGetProperty("minimumPrice", out _).Should().BeFalse();
        JsonElement.DeepEquals(_tools["get_service_by_id"].ProtocolTool.OutputSchema!.Value,
            _tools["update_service"].ProtocolTool.OutputSchema!.Value).Should().BeTrue();
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Edicao_PreservaNoComandoADiferencaEntreEtiquetasNulasEVazias(bool clearTags)
    {
        var command = UpdateInput();
        if (clearTags)
        {
            command["tagIds"] = new JsonArray();
        }

        await Invoke("update_service", "command", command);

        await _dispatcher.Received(1).Send(Arg.Is<ICommand<ServiceResponse>>(request =>
                request is UpdateServiceCommand && ((UpdateServiceCommand)request).ServiceId == _service.Id
                && (clearTags ? ((UpdateServiceCommand)request).TagIds!.Count == 0 : ((UpdateServiceCommand)request).TagIds == null)
                && ((UpdateServiceCommand)request).ScheduleBuffer == null
                && ((UpdateServiceCommand)request).PatientGuidance == null
                && ((UpdateServiceCommand)request).ReturnSuggestionDays == null),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Edicao_EncaminhaVOsNormalizadosEDevolveOCadastroSalvo()
    {
        var command = UpdateInput();
        var categoryId = Guid.NewGuid();
        var tagId = Guid.NewGuid();
        command["categoryId"] = JsonValue.Create(categoryId);
        command["tagIds"] = JsonSerializer.SerializeToNode(new[] { tagId });
        command["patientGuidance"] = JsonNode.Parse("""{"before":"  Trazer exames  ","after":"  "}""");
        command["scheduleBuffer"] = JsonNode.Parse("""{"beforeMinutes":null,"afterMinutes":5}""");
        command["returnSuggestionDays"] = 30;

        var result = await Invoke("update_service", "command", command);

        await _dispatcher.Received(1).Send(Arg.Is<ICommand<ServiceResponse>>(request =>
                request is UpdateServiceCommand && ((UpdateServiceCommand)request).PatientGuidance!.Before == "Trazer exames"
                && ((UpdateServiceCommand)request).PatientGuidance!.After == null
                && ((UpdateServiceCommand)request).ScheduleBuffer!.BeforeMinutes == 0
                && ((UpdateServiceCommand)request).ScheduleBuffer!.AfterMinutes == 5
                && ((UpdateServiceCommand)request).CategoryId == categoryId
                && ((UpdateServiceCommand)request).TagIds!.Single() == tagId
                && ((UpdateServiceCommand)request).ReturnSuggestionDays == 30
                && ((UpdateServiceCommand)request).Pricing.MaxDiscountPercentage == 0),
            Arg.Any<CancellationToken>());
        result.IsError.Should().BeFalse();
        result.StructuredContent!.Value.GetProperty("status").GetString().Should().Be("inactive");
    }

    [Fact]
    public async Task Edicao_ComVOInvalido_NaoEncaminhaOComando()
    {
        var command = UpdateInput();
        command["duration"]!["maxMinutes"] = 10;

        var act = async () => await Invoke("update_service", "command", command);

        await act.Should().ThrowAsync<JsonException>();
        await _dispatcher.DidNotReceive().Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData("Service.NotFound", false)]
    [InlineData("Service.DuplicateName", true)]
    [InlineData("Category.NotFound", false)]
    [InlineData("Tag.NotFound", false)]
    [InlineData("Service.ConcurrentUpdate", true)]
    public async Task Edicao_PropagaCodigoETipoDaFalhaDaAplicacao(string code, bool conflict)
    {
        var error = conflict ? Error.Conflict(code, "Conflito.") : Error.NotFound(code, "Não encontrado.");
        _dispatcher.Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Failure<ServiceResponse>(error));

        var result = await Invoke("update_service", "command", UpdateInput());

        AssertError(result, code, conflict ? ErrorType.Conflict : ErrorType.NotFound);
    }

    [Fact]
    public async Task Consulta_PropagaNaoEncontradoSemRespostaDeSucesso()
    {
        _dispatcher.Query(Arg.Any<IQuery<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Failure<ServiceResponse>(Error.NotFound("Service.NotFound", "Não encontrado.")));

        var result = await Invoke("get_service_by_id", "query", JsonSerializer.SerializeToNode(new { serviceId = _service.Id }));

        AssertError(result, "Service.NotFound", ErrorType.NotFound);
    }

    private JsonObject UpdateInput()
    {
        var command = JsonNode.Parse("""
            {
              "name": "Consulta",
              "duration": { "minMinutes": 30, "defaultMinutes": 50, "maxMinutes": 60 },
              "pricing": { "price": 150.50 },
              "modality": { "attendsInPerson": true, "attendsOnline": false }
            }
            """)!.AsObject();
        command["serviceId"] = JsonValue.Create(_service.Id);
        return command;
    }

    private async Task<CallToolResult> Invoke(string name, string? argument = null, JsonNode? input = null)
    {
        var parameters = new CallToolRequestParams
        {
            Name = name,
            Arguments = argument is null ? [] : new Dictionary<string, JsonElement>
            {
                [argument] = JsonSerializer.SerializeToElement(input),
            },
        };
        var context = new RequestContext<CallToolRequestParams>(Substitute.For<McpServer>(),
            new JsonRpcRequest { Id = new RequestId(1), Method = "tools/call" }, parameters)
        {
            Services = _provider,
        };
        return await _tools[name].InvokeAsync(context, TestContext.Current.CancellationToken);
    }

    private JsonElement Input(string name, string argument) =>
        _tools[name].ProtocolTool.InputSchema.GetProperty("properties").GetProperty(argument);

    private static IEnumerable<string?> Required(JsonElement schema) => schema.TryGetProperty("required", out var required)
        ? required.EnumerateArray().Select(item => item.GetString())
        : [];

    private static void AssertError(CallToolResult result, string code, ErrorType type)
    {
        result.IsError.Should().BeTrue();
        result.StructuredContent.Should().BeNull();
        using var content = JsonDocument.Parse(((TextContentBlock)result.Content.Single()).Text);
        content.RootElement.GetProperty("error").GetProperty("code").GetString().Should().Be(code);
        content.RootElement.GetProperty("error").GetProperty("type").GetString().Should().Be(type.ToString());
    }
}
