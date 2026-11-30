using System.ComponentModel;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;
using ServicesService.Mcp.Extensions;
using ServicesService.Mcp.Setup;
using Result = Admin.SharedKernel.Result;

namespace ServicesService.Tests.Mcp;

public sealed class ValueObjectToolSchemaTests : IDisposable
{
    private readonly ServiceProvider _provider;
    private readonly McpServerTool _tool;

    public ValueObjectToolSchemaTests()
    {
        var services = new ServiceCollection();
        var options = services.AddMcpValueObjectInputs(TimeProvider.System);
        services.AddMcpServer().WithTools<ProbeTools>(options);
        _provider = services.BuildServiceProvider();
        _ = _provider.GetRequiredService<IOptions<McpServerOptions>>().Value;
        _tool = _provider.GetServices<McpServerTool>().Single(tool => tool.ProtocolTool.Name == "probe_value_objects");
    }

    public void Dispose() => _provider.Dispose();

    [Fact]
    public void NovoValueObject_GeraSchemaSemRegistroDoTipo()
    {
        var package = Property(Input, "package");
        Types(package).Should().Equal("object");
        Required(package).Should().Equal("child");
        package.GetProperty("description").GetString().Should().Be("Pacote de valores.");

        var child = Property(package, "child");
        Types(child).Should().Equal("object");
        Required(child).Should().Equal("amount");
        Types(Property(child, "amount")).Should().BeEquivalentTo("number", "null");
        Property(child, "precision").GetProperty("default").GetInt32().Should().Be(2);
        child.GetProperty("description").GetString().Should().Be("Valor principal.");
        child.GetProperty("properties").TryGetProperty("rounded", out _).Should().BeFalse();
    }

    [Fact]
    public void NovosValueObjects_DescrevemListasArraysEDicionarios()
    {
        var package = Property(Input, "package");
        var items = Property(package, "items");
        Types(items).Should().BeEquivalentTo("array", "null");
        var item = items.GetProperty("items");
        Types(item).Should().BeEquivalentTo("object", "null");
        Property(item, "amount").Should().NotBe(default(JsonElement));

        var values = Property(Input, "values");
        Types(values.GetProperty("items")).Should().Equal("object");
        Property(values.GetProperty("items"), "amount").Should().NotBe(default(JsonElement));

        var lookup = Property(package, "lookup").GetProperty("additionalProperties");
        Types(lookup).Should().BeEquivalentTo("object", "null");
        Property(lookup, "precision").GetProperty("default").GetInt32().Should().Be(2);
    }

    [Fact]
    public void ColecoesDentroDeUmValueObject_PreservamElementosNaoAnulaveis()
    {
        foreach (var owner in new[] { Input, _tool.ProtocolTool.OutputSchema!.Value })
        {
            var batch = Property(owner, "strict");
            Types(Property(batch, "items").GetProperty("items")).Should().Equal("object");
            Types(Property(batch, "lookup").GetProperty("additionalProperties")).Should().Equal("object");
            Types(Property(batch, "nested").GetProperty("items").GetProperty("items")).Should().Equal("object");
        }
    }

    [Fact]
    public void ColecaoDeUmValueObject_PreservaDiferencaEntreEntradaESaida()
    {
        var input = Property(Property(Input, "normalized"), "values");
        Types(input).Should().BeEquivalentTo("array", "null");
        Types(input.GetProperty("items")).Should().BeEquivalentTo("object", "null");

        var output = Property(Property(_tool.ProtocolTool.OutputSchema!.Value, "normalized"), "values");
        Types(output).Should().Equal("array");
        Types(output.GetProperty("items")).Should().Equal("object");
    }

    [Fact]
    public void NovosValueObjects_DeTextoEDataSaoReconhecidosDentroDeOutroValueObject()
    {
        var package = Property(Input, "package");
        Types(Property(package, "label")).Should().BeEquivalentTo("string", "null");
        var date = Property(package, "date");
        Types(date).Should().BeEquivalentTo("string", "null");
        date.GetProperty("format").GetString().Should().Be("date");
    }

    [Fact]
    public void NovoValueObject_RespostaPublicaAsPartesEfetivamenteSerializadas()
    {
        var package = Property(_tool.ProtocolTool.OutputSchema!.Value, "package");
        Required(package).Should().BeEquivalentTo("child", "items", "lookup", "label", "date");
        var child = Property(package, "child");
        Required(child).Should().BeEquivalentTo("amount", "precision");
        Types(Property(child, "amount")).Should().Equal("number");
        Types(Property(child, "precision")).Should().Equal("integer");
        child.GetProperty("properties").TryGetProperty("rounded", out _).Should().BeFalse();
    }

    [Fact]
    public void NovoValueObject_ComoParametroDiretoPreservaOContrato()
    {
        var tool = _provider.GetServices<McpServerTool>().Single(tool => tool.ProtocolTool.Name == "probe_direct_value_object");
        var command = tool.ProtocolTool.InputSchema.GetProperty("properties").GetProperty("command");

        Types(command).Should().Equal("object");
        Required(command).Should().Equal("child");
        Types(Property(command, "child")).Should().Equal("object");
        Types(tool.ProtocolTool.OutputSchema!.Value).Should().Equal("object");
    }

    [Fact]
    public void NovoValueObject_ComoParametroOpcionalPreservaNulabilidadeEValorPadrao()
    {
        var tool = _provider.GetServices<McpServerTool>().Single(tool => tool.ProtocolTool.Name == "probe_optional_value_object");
        var command = tool.ProtocolTool.InputSchema.GetProperty("properties").GetProperty("command");

        Types(command).Should().BeEquivalentTo("object", "null");
        Required(tool.ProtocolTool.InputSchema).Should().BeEmpty();
        command.GetProperty("default").ValueKind.Should().Be(JsonValueKind.Null);
    }

    [Fact]
    public async Task NovoValueObject_InvocacaoUsaOsConversoresCompartilhados()
    {
        var command = JsonSerializer.Deserialize<JsonElement>("""
            {
              "package": {
                "child": { "amount": 12.34 },
                "items": [null, { "amount": 5, "precision": 1 }],
                "lookup": { "one": { "amount": 7 } },
                "label": "  novo  ",
                "date": "2026-01-02"
              },
              "values": [{ "amount": 3 }]
            }
            """);
        var context = new RequestContext<CallToolRequestParams>(Substitute.For<McpServer>(),
            new JsonRpcRequest { Id = new RequestId(1), Method = "tools/call" }, new CallToolRequestParams
            {
                Name = "probe_value_objects",
                Arguments = new Dictionary<string, JsonElement> { ["command"] = command },
            })
        {
            Services = _provider,
        };

        var result = await _tool.InvokeAsync(context, TestContext.Current.CancellationToken);

        var package = result.StructuredContent!.Value.GetProperty("package");
        package.GetProperty("child").GetProperty("precision").GetInt32().Should().Be(2);
        package.GetProperty("items")[0].ValueKind.Should().Be(JsonValueKind.Null);
        package.GetProperty("lookup").GetProperty("one").GetProperty("amount").GetDecimal().Should().Be(7);
        package.GetProperty("label").GetString().Should().Be("novo");
        package.GetProperty("date").GetString().Should().Be("2026-01-02");
    }

    private JsonElement Input => _tool.ProtocolTool.InputSchema.GetProperty("properties").GetProperty("command");

    private static JsonElement Property(JsonElement schema, string name) => schema.GetProperty("properties").GetProperty(name);

    private static IEnumerable<string?> Required(JsonElement schema) => schema.TryGetProperty("required", out var required)
        ? required.EnumerateArray().Select(item => item.GetString()) : [];

    private static IEnumerable<string?> Types(JsonElement schema) => schema.GetProperty("type") is { ValueKind: JsonValueKind.Array } types
        ? types.EnumerateArray().Select(item => item.GetString()) : [schema.GetProperty("type").GetString()];

    public sealed class ProbeTools
    {
        [McpServerTool(Name = "probe_value_objects", UseStructuredContent = true, OutputSchemaType = typeof(ProbeRequest))]
        public CallToolResult Echo(ProbeRequest command) => Result.Success(command).ToToolResult();

        [McpServerTool(Name = "probe_direct_value_object", UseStructuredContent = true, OutputSchemaType = typeof(Package))]
        public CallToolResult EchoDirect(Package command) => Result.Success(command).ToToolResult();

        [McpServerTool(Name = "probe_optional_value_object")]
        public CallToolResult EchoOptional(Package? command = null) => Result.Success(command).ToToolResult();
    }

    public sealed record ProbeRequest(
        [property: Description("Pacote de valores.")] Package Package,
        Measure[] Values,
        StrictBatch? Strict = null,
        NormalizedBatch? Normalized = null);

    public sealed record StrictBatch : IObjectValueObject<StrictBatch>
    {
        public IReadOnlyList<Measure> Items { get; }
        public IReadOnlyDictionary<string, Measure> Lookup { get; }
        public IReadOnlyList<IReadOnlyList<Measure>>? Nested { get; }

        private StrictBatch(IReadOnlyList<Measure> items, IReadOnlyDictionary<string, Measure> lookup,
            IReadOnlyList<IReadOnlyList<Measure>>? nested) => (Items, Lookup, Nested) = (items, lookup, nested);

        public static ParseResult<StrictBatch> Create(IReadOnlyList<Measure> items, IReadOnlyDictionary<string, Measure> lookup,
            IReadOnlyList<IReadOnlyList<Measure>>? nested = null) =>
            ParseResult<StrictBatch>.Success(new StrictBatch(items, lookup, nested));
    }

    public sealed record NormalizedBatch : IObjectValueObject<NormalizedBatch>
    {
        public IReadOnlyList<Measure> Values { get; }

        private NormalizedBatch(IReadOnlyList<Measure> values) => Values = values;

        public static ParseResult<NormalizedBatch> Create(IReadOnlyList<Measure?>? values = null) =>
            ParseResult<NormalizedBatch>.Success(new NormalizedBatch(values?.OfType<Measure>().ToArray() ?? []));
    }

    public sealed record Measure : IObjectValueObject<Measure>
    {
        public decimal Amount { get; }
        public int Precision { get; }
        public decimal Rounded => decimal.Round(Amount, Precision);

        private Measure(decimal amount, int precision) => (Amount, Precision) = (amount, precision);

        public static ParseResult<Measure> Create(decimal? amount, int? precision = 2) => amount is { } value
            ? ParseResult<Measure>.Success(new Measure(value, precision ?? 2))
            : ParseResult<Measure>.Failure("Informe o valor.");
    }

    public sealed record Package : IObjectValueObject<Package>
    {
        [Description("Valor principal.")]
        public Measure Child { get; }
        public IReadOnlyList<Measure?>? Items { get; }
        public IReadOnlyDictionary<string, Measure?>? Lookup { get; }
        public Label? Label { get; }
        public CalendarDay? Date { get; }

        private Package(Measure child, IReadOnlyList<Measure?>? items, IReadOnlyDictionary<string, Measure?>? lookup, Label? label, CalendarDay? date) =>
            (Child, Items, Lookup, Label, Date) = (child, items, lookup, label, date);

        public static ParseResult<Package> Create(Measure child, IReadOnlyList<Measure?>? items = null,
            IReadOnlyDictionary<string, Measure?>? lookup = null, Label? label = null, CalendarDay? date = null) =>
            ParseResult<Package>.Success(new Package(child, items, lookup, label, date));
    }

    public sealed record Label(string Value) : IStringValueObject<Label>
    {
        public static ParseResult<Label> Create(string? raw) => string.IsNullOrWhiteSpace(raw)
            ? ParseResult<Label>.Failure("Informe o texto.") : ParseResult<Label>.Success(new Label(raw.Trim()));
        public static Label Restore(string value) => new(value);
    }

    public sealed record CalendarDay(DateOnly Value) : IDateValueObject<CalendarDay>
    {
        public static ParseResult<CalendarDay> Create(DateOnly value, DateOnly today) => ParseResult<CalendarDay>.Success(new(value));
        public static CalendarDay Restore(DateOnly value) => new(value);
    }
}
