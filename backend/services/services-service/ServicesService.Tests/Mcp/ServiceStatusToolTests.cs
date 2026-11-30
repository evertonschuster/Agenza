using System.Reflection;
using System.Text.Json;
using Admin.SharedKernel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Application.Services;
using ServicesService.Application.Services.DeactivateService;
using ServicesService.Application.Services.ReactivateService;
using ServicesService.Mcp.Setup;
using ServicesService.Mcp.Tools;
using Result = Admin.SharedKernel.Result;

namespace ServicesService.Tests.Mcp;

public sealed class ServiceStatusToolTests : IDisposable
{
    private readonly IDispatcher _dispatcher = Substitute.For<IDispatcher>();
    private readonly ServiceProvider _provider;
    private readonly Dictionary<string, McpServerTool> _tools;
    private readonly Guid _serviceId = Guid.NewGuid();

    public ServiceStatusToolTests()
    {
        var services = new ServiceCollection();
        services.AddSingleton(_dispatcher);
        var options = services.AddMcpValueObjectInputs(TimeProvider.System);
        services.AddMcpServer().WithTools([typeof(ServicesTools)], options);
        _provider = services.BuildServiceProvider();
        _ = _provider.GetRequiredService<IOptions<McpServerOptions>>().Value;
        _tools = _provider.GetServices<McpServerTool>().ToDictionary(tool => tool.ProtocolTool.Name);

        var service = Service.Create(_serviceId, 7, new ServiceData(
            "Consulta", "Avaliação inicial", ServiceDuration.Create(30, 50, 60).Value,
            ScheduleBuffer.Create(5, 10).Value, Pricing.Create(150.50m, 10.25m).Value,
            null, ServiceModality.Create(true, true).Value,
            PatientGuidance.Create("Trazer exames", "Repouso").Value, 30)).Value;
        var active = ServiceResponse.FromService(service, null, []);
        service.Inactivate();
        var inactive = ServiceResponse.FromService(service, null, []);
        _dispatcher.Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(call => Result.Success(call.Arg<ICommand<ServiceResponse>>() is DeactivateServiceCommand ? inactive : active));
    }

    public void Dispose() => _provider.Dispose();

    [Theory]
    [InlineData("deactivate_service", "Desativar serviço")]
    [InlineData("reactivate_service", "Reativar serviço")]
    public void Contrato_PublicaMutacaoAutenticadaReversivelEIdempotenteComIdDescrito(string name, string title)
    {
        var tool = _tools[name].ProtocolTool;
        tool.Title.Should().Be(title);
        tool.Description.Should().NotBeNullOrWhiteSpace();
        tool.Annotations!.ReadOnlyHint.Should().BeFalse();
        tool.Annotations.DestructiveHint.Should().BeFalse();
        tool.Annotations.IdempotentHint.Should().BeTrue();
        tool.Annotations.OpenWorldHint.Should().BeFalse();
        typeof(ServicesTools).GetCustomAttribute<AuthorizeAttribute>().Should().NotBeNull();

        tool.InputSchema.GetProperty("properties").EnumerateObject().Select(property => property.Name)
            .Should().Equal("command");
        tool.InputSchema.GetProperty("required").EnumerateArray().Select(item => item.GetString())
            .Should().Equal("command");
        var command = tool.InputSchema.GetProperty("properties").GetProperty("command");
        command.GetProperty("description").GetString().Should().NotBeNullOrWhiteSpace();
        command.GetProperty("required").EnumerateArray().Select(item => item.GetString()).Should().Equal("serviceId");
        command.GetProperty("properties").EnumerateObject().Select(property => property.Name).Should().Equal("serviceId");
        var id = command.GetProperty("properties").GetProperty("serviceId");
        id.GetProperty("format").GetString().Should().Be("uuid");
        id.GetProperty("description").GetString().Should().NotBeNullOrWhiteSpace();
        JsonElement.DeepEquals(tool.OutputSchema!.Value, _tools["get_service_by_id"].ProtocolTool.OutputSchema!.Value)
            .Should().BeTrue();
    }

    [Theory]
    [InlineData("deactivate_service", true, "inactive")]
    [InlineData("reactivate_service", false, "active")]
    public async Task Situacao_EncaminhaOComandoCorretoEDevolveOCadastroCompleto(string name, bool deactivate, string status)
    {
        var result = await Invoke(name);

        await _dispatcher.Received(1).Send(Arg.Is<ICommand<ServiceResponse>>(command => deactivate
                ? command is DeactivateServiceCommand && ((DeactivateServiceCommand)command).ServiceId == _serviceId
                : command is ReactivateServiceCommand && ((ReactivateServiceCommand)command).ServiceId == _serviceId),
            Arg.Any<CancellationToken>());
        result.IsError.Should().BeFalse();
        var content = result.StructuredContent!.Value;
        content.GetProperty("id").GetGuid().Should().Be(_serviceId);
        content.GetProperty("code").GetInt32().Should().Be(7);
        content.GetProperty("status").GetString().Should().Be(status);
        content.GetProperty("name").GetString().Should().Be("Consulta");
        content.GetProperty("description").GetString().Should().Be("Avaliação inicial");
        content.GetProperty("duration").GetProperty("defaultMinutes").GetInt32().Should().Be(50);
        content.GetProperty("pricing").GetProperty("price").GetDecimal().Should().Be(150.50m);
        content.GetProperty("pricing").GetProperty("maxDiscountPercentage").GetDecimal().Should().Be(10.25m);
        content.GetProperty("scheduleBuffer").GetProperty("beforeMinutes").GetInt32().Should().Be(5);
        content.GetProperty("modality").GetProperty("attendsOnline").GetBoolean().Should().BeTrue();
        content.GetProperty("patientGuidance").GetProperty("after").GetString().Should().Be("Repouso");
        content.GetProperty("returnSuggestionDays").GetInt32().Should().Be(30);
        ((TextContentBlock)result.Content.Single()).Text.Should().Be(content.GetRawText());
    }

    [Theory]
    [InlineData("deactivate_service", "Service.NotFound", false)]
    [InlineData("reactivate_service", "Service.NotFound", false)]
    [InlineData("deactivate_service", "Service.SaveFailed", true)]
    [InlineData("reactivate_service", "Service.SaveFailed", true)]
    public async Task Situacao_PropagaCodigoETipoDaFalhaDaAplicacao(string name, string code, bool conflict)
    {
        var error = conflict ? Error.Conflict(code, "Conflito.") : Error.NotFound(code, "Não encontrado.");
        _dispatcher.Send(Arg.Any<ICommand<ServiceResponse>>(), Arg.Any<CancellationToken>())
            .Returns(Result.Failure<ServiceResponse>(error));

        var result = await Invoke(name);

        result.IsError.Should().BeTrue();
        result.StructuredContent.Should().BeNull();
        using var content = JsonDocument.Parse(((TextContentBlock)result.Content.Single()).Text);
        content.RootElement.GetProperty("error").GetProperty("code").GetString().Should().Be(code);
        content.RootElement.GetProperty("error").GetProperty("type").GetString()
            .Should().Be((conflict ? ErrorType.Conflict : ErrorType.NotFound).ToString());
    }

    private async Task<CallToolResult> Invoke(string name)
    {
        var parameters = new CallToolRequestParams
        {
            Name = name,
            Arguments = new Dictionary<string, JsonElement>
            {
                ["command"] = JsonSerializer.SerializeToElement(new { serviceId = _serviceId }),
            },
        };
        var context = new RequestContext<CallToolRequestParams>(Substitute.For<McpServer>(),
            new JsonRpcRequest { Id = new RequestId(1), Method = "tools/call" }, parameters)
        {
            Services = _provider,
        };
        return await _tools[name].InvokeAsync(context, TestContext.Current.CancellationToken);
    }
}
