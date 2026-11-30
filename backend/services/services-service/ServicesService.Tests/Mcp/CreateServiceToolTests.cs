using System.Reflection;
using System.Text.Json;
using Admin.SharedKernel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Application.Services;
using ServicesService.Application.Services.CreateService;
using ServicesService.Mcp.Setup;
using ServicesService.Mcp.Tools;
using Result = Admin.SharedKernel.Result;

namespace ServicesService.Tests.Mcp;

public sealed class CreateServiceToolTests : IDisposable
{
    private const string Command = """
        {
          "name": "Consulta",
          "duration": { "minMinutes": 30, "defaultMinutes": 50, "maxMinutes": 60 },
          "pricing": { "price": 150.50 },
          "modality": { "attendsInPerson": true, "attendsOnline": false }
        }
        """;

    private readonly IDispatcher _dispatcher = Substitute.For<IDispatcher>();
    private readonly ServiceProvider _provider;
    private readonly McpServerTool _tool;

    public CreateServiceToolTests()
    {
        var services = new ServiceCollection();
        services.AddSingleton(_dispatcher);
        var options = services.AddMcpValueObjectInputs(TimeProvider.System);
        services.AddMcpServer().WithTools([typeof(ServicesTools), typeof(ClientsTools), typeof(TagsTools)], options);
        _provider = services.BuildServiceProvider();
        _ = _provider.GetRequiredService<IOptions<McpServerOptions>>().Value;
        _tool = _provider.GetServices<McpServerTool>().Single(tool => tool.ProtocolTool.Name == "create_service");

        _dispatcher.Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                var command = (CreateServiceCommand)call.Arg<ICommand<ServiceResponse>>();
                return Result.Success(ServiceResponse.FromService(command.ToModel(7).Value, null, []));
            });
    }

    public void Dispose() => _provider.Dispose();

    [Fact]
    public void Contrato_PublicaCriacaoAutenticadaComUmaUnicaEntrada()
    {
        var tool = _tool.ProtocolTool;
        tool.Title.Should().Be("Criar serviço");
        tool.Annotations!.ReadOnlyHint.Should().BeFalse();
        tool.Annotations.DestructiveHint.Should().BeFalse();
        tool.Annotations.IdempotentHint.Should().BeFalse();
        tool.Annotations.OpenWorldHint.Should().BeFalse();
        typeof(ServicesTools).GetCustomAttribute<AuthorizeAttribute>().Should().NotBeNull();
        tool.InputSchema.GetProperty("properties").EnumerateObject().Select(property => property.Name)
            .Should().Equal("command");
        Required(tool.InputSchema).Should().Equal("command");
        Required(Input).Should().BeEquivalentTo("name", "duration", "pricing", "modality");

        var properties = Input.GetProperty("properties");
        properties.TryGetProperty("tenantId", out _).Should().BeFalse();
        properties.TryGetProperty("id", out _).Should().BeFalse();
        properties.TryGetProperty("code", out _).Should().BeFalse();
        properties.TryGetProperty("status", out _).Should().BeFalse();
    }

    [Fact]
    public void Schema_DescreveAsPartesDosObjetosSemPublicarPropriedadesCalculadas()
    {
        var duration = Property(Input, "duration");
        Types(duration).Should().Equal("object");
        Required(duration).Should().BeEquivalentTo("minMinutes", "defaultMinutes", "maxMinutes");
        Types(Property(duration, "defaultMinutes")).Should().Contain("integer");
        duration.GetProperty("description").GetString().Should().Contain("minutos");

        var pricing = Property(Input, "pricing");
        Required(pricing).Should().Equal("price");
        Types(Property(pricing, "price")).Should().Contain("number");
        Property(pricing, "maxDiscountPercentage").GetProperty("default").ValueKind.Should().Be(JsonValueKind.Null);
        pricing.GetProperty("properties").EnumerateObject().Select(property => property.Name)
            .Should().BeEquivalentTo("price", "maxDiscountPercentage");

        var modality = Property(Input, "modality");
        Required(modality).Should().BeEquivalentTo("attendsInPerson", "attendsOnline");
        Types(Property(modality, "attendsOnline")).Should().Contain("boolean");
    }

    [Fact]
    public void Schema_PreservaNulabilidadeEPadroesDosCamposOpcionais()
    {
        var buffer = Property(Input, "scheduleBuffer");
        Types(buffer).Should().BeEquivalentTo("object", "null");
        Required(buffer).Should().BeEmpty();
        var before = Property(buffer, "beforeMinutes");
        Types(before).Should().BeEquivalentTo("integer", "null");
        before.GetProperty("default").GetInt32().Should().Be(0);

        var guidance = Property(Input, "patientGuidance");
        Types(guidance).Should().BeEquivalentTo("object", "null");
        Required(guidance).Should().BeEmpty();
        Types(Property(guidance, "before")).Should().BeEquivalentTo("string", "null");
        Property(guidance, "after").GetProperty("default").ValueKind.Should().Be(JsonValueKind.Null);
    }

    [Fact]
    public void SchemaDaResposta_DescreveOsValoresSerializadosAposAplicarOsPadroes()
    {
        var output = _tool.ProtocolTool.OutputSchema!.Value;
        var pricing = Property(output, "pricing");
        Required(pricing).Should().BeEquivalentTo("price", "maxDiscountPercentage");
        Types(Property(pricing, "maxDiscountPercentage")).Should().Equal("number");
        pricing.GetProperty("properties").TryGetProperty("minimumPrice", out _).Should().BeFalse();
        Types(Property(output, "scheduleBuffer")).Should().Equal("object");
        Types(Property(Property(output, "scheduleBuffer"), "beforeMinutes")).Should().Equal("integer");
        Types(Property(Property(output, "patientGuidance"), "before")).Should().BeEquivalentTo("string", "null");
        Property(output, "status").GetProperty("enum").EnumerateArray().Select(item => item.GetString())
            .Should().BeEquivalentTo("active", "inactive");
    }

    [Fact]
    public void Schema_MantemOsContratosDeTextoEDataDasFerramentasExistentes()
    {
        var client = _provider.GetServices<McpServerTool>().Single(tool => tool.ProtocolTool.Name == "create_client");
        var command = client.ProtocolTool.InputSchema.GetProperty("properties").GetProperty("command");
        Types(Property(command, "fullName")).Should().Equal("string");
        var birthDate = Property(command, "birthDate");
        Types(birthDate).Should().BeEquivalentTo("string", "null");
        birthDate.GetProperty("format").GetString().Should().Be("date");

        var tags = _provider.GetServices<McpServerTool>().Single(tool => tool.ProtocolTool.Name == "list_tags");
        var query = tags.ProtocolTool.InputSchema.GetProperty("properties").GetProperty("query");
        Types(Property(query, "search")).Should().BeEquivalentTo("string", "null");
        Property(query, "page").GetProperty("default").GetInt32().Should().Be(1);
    }

    [Fact]
    public async Task Criacao_PassaOComandoTipadoEDevolveOCadastroEstruturado()
    {
        using var cancellation = CancellationTokenSource.CreateLinkedTokenSource(TestContext.Current.CancellationToken);
        var result = await Invoke(Command, cancellation.Token);

        await _dispatcher.Received(1).Send(Arg.Is<ICommand<ServiceResponse>>(request =>
                request is CreateServiceCommand && ((CreateServiceCommand)request).Duration.DefaultMinutes == 50
                && ((CreateServiceCommand)request).Pricing.Price == 150.50m), cancellation.Token);
        result.IsError.Should().BeFalse();
        var content = result.StructuredContent!.Value;
        content.GetProperty("code").GetInt32().Should().Be(7);
        content.GetProperty("id").GetGuid().Should().NotBeEmpty();
        content.GetProperty("status").GetString().Should().Be("active");
        content.GetProperty("categoryId").ValueKind.Should().Be(JsonValueKind.Null);
        content.GetProperty("tags").GetArrayLength().Should().Be(0);
        content.GetProperty("pricing").GetProperty("maxDiscountPercentage").GetDecimal().Should().Be(0);
        content.GetProperty("scheduleBuffer").GetProperty("beforeMinutes").GetInt32().Should().Be(0);
        ((TextContentBlock)result.Content.Single()).Text.Should().Be(content.GetRawText());
    }

    [Fact]
    public async Task Criacao_RecebeObjetosNormalizadosPelosConversoresCompartilhados()
    {
        var command = Command.Replace("\"name\": \"Consulta\",", """
            "name": "Consulta",
            "scheduleBuffer": { "beforeMinutes": null, "afterMinutes": 5 },
            "patientGuidance": { "before": "  Jejum.  ", "after": "  " },
            "returnSuggestionDays": 30,
            "categoryId": "11111111-1111-1111-1111-111111111111",
            "tagIds": ["22222222-2222-2222-2222-222222222222"],
            """);

        await Invoke(command, TestContext.Current.CancellationToken);

        await _dispatcher.Received(1).Send(Arg.Is<ICommand<ServiceResponse>>(request =>
            request is CreateServiceCommand
            && ((CreateServiceCommand)request).PatientGuidance!.Before == "Jejum."
            && ((CreateServiceCommand)request).PatientGuidance!.After == null
            && ((CreateServiceCommand)request).ScheduleBuffer!.BeforeMinutes == 0
            && ((CreateServiceCommand)request).ScheduleBuffer!.AfterMinutes == 5
            && ((CreateServiceCommand)request).ReturnSuggestionDays == 30
            && ((CreateServiceCommand)request).CategoryId == Guid.Parse("11111111-1111-1111-1111-111111111111")
            && ((CreateServiceCommand)request).TagIds!.Single() == Guid.Parse("22222222-2222-2222-2222-222222222222")),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Criacao_ComObjetoInvalido_NaoEnviaOComando()
    {
        var act = async () => await Invoke(Command.Replace("\"maxMinutes\": 60", "\"maxMinutes\": 10"), TestContext.Current.CancellationToken);

        await act.Should().ThrowAsync<JsonException>();
        await _dispatcher.DidNotReceive().Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData("Service.DuplicateName", ErrorType.Conflict)]
    [InlineData("Category.NotFound", ErrorType.NotFound)]
    [InlineData("Tag.NotFound", ErrorType.NotFound)]
    public async Task Criacao_PropagaAFalhaDaAplicacao(string code, ErrorType type)
    {
        var error = type == ErrorType.Conflict
            ? Error.Conflict(code, "Nome já cadastrado.")
            : Error.NotFound(code, "Registro não encontrado.");
        _dispatcher.Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Failure<ServiceResponse>(error));

        var result = await Invoke(Command, TestContext.Current.CancellationToken);

        result.IsError.Should().BeTrue();
        result.StructuredContent.Should().BeNull();
        using var content = JsonDocument.Parse(((TextContentBlock)result.Content.Single()).Text);
        content.RootElement.GetProperty("error").GetProperty("code").GetString().Should().Be(code);
        content.RootElement.GetProperty("error").GetProperty("type").GetString().Should().Be(type.ToString());
    }

    private JsonElement Input => _tool.ProtocolTool.InputSchema.GetProperty("properties").GetProperty("command");

    private async Task<CallToolResult> Invoke(string command, CancellationToken cancellationToken)
    {
        var parameters = new CallToolRequestParams
        {
            Name = "create_service",
            Arguments = new Dictionary<string, JsonElement> { ["command"] = JsonSerializer.Deserialize<JsonElement>(command) },
        };
        var context = new RequestContext<CallToolRequestParams>(Substitute.For<McpServer>(),
            new JsonRpcRequest { Id = new RequestId(1), Method = "tools/call" }, parameters)
        {
            Services = _provider,
        };
        return await _tool.InvokeAsync(context, cancellationToken);
    }

    private static JsonElement Property(JsonElement schema, string name) => schema.GetProperty("properties").GetProperty(name);

    private static IEnumerable<string?> Required(JsonElement schema) => schema.TryGetProperty("required", out var required)
        ? required.EnumerateArray().Select(item => item.GetString())
        : [];

    private static IEnumerable<string?> Types(JsonElement schema) => schema.GetProperty("type") is { ValueKind: JsonValueKind.Array } types
        ? types.EnumerateArray().Select(item => item.GetString())
        : [schema.GetProperty("type").GetString()];
}
