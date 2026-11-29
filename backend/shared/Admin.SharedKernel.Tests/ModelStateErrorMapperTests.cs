using System.Text;
using System.Text.Json;
using Admin.SharedKernel.AspNetCore;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Formatters;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Admin.SharedKernel.Tests;

public class ModelStateErrorMapperTests
{
    private sealed record Command(string Name, Span? Span, IReadOnlyList<Span>? Spans);

    private sealed record Span : IObjectValueObject<Span>
    {
        public int From { get; }
        public decimal Price { get; }
        public string Label { get; }

        private Span(int from, decimal price, string label)
        {
            From = from;
            Price = price;
            Label = label;
        }

        public static ParseResult<Span> Create(int? from, decimal? price, string? label)
        {
            if (from is not { } start || price is not { } amount || string.IsNullOrWhiteSpace(label))
            {
                return ParseResult<Span>.Failure("Informe o início, o preço e o rótulo.");
            }

            return ParseResult<Span>.Success(new Span(start, amount, label));
        }
    }

    private static async Task<Error> MapFromTheRealFormatter(string body)
    {
        var json = new JsonOptions();
        json.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        json.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
        json.JsonSerializerOptions.AddValueObjectConverters(TimeProvider.System);

        var formatter = new SystemTextJsonInputFormatter(json, NullLogger<SystemTextJsonInputFormatter>.Instance);
        var http = new DefaultHttpContext();
        http.Request.ContentType = "application/json";
        http.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes(body));
        var modelState = new ModelStateDictionary();
        var metadata = new EmptyModelMetadataProvider().GetMetadataForType(typeof(Command));
        var context = new InputFormatterContext(http, "command", modelState, metadata, (stream, encoding) => new StreamReader(stream, encoding));

        await formatter.ReadAsync(context);

        return ModelStateErrorMapper.ToError(modelState);
    }

    [Theory]
    [InlineData("""{ "name": "a", "span": { "from": 1.5, "price": 2, "label": "x" } }""", "span", "Informe um número inteiro.")]
    [InlineData("""{ "name": "a", "span": { "from": 1, "price": "abc", "label": "x" } }""", "span", "Informe um número.")]
    [InlineData("""{ "name": "a", "span": { "from": 1, "price": 2, "label": 5 } }""", "span", "Informe um texto.")]
    [InlineData("""{ "name": "a", "spans": [ { "from": 1, "price": 2, "label": "x" }, { "from": "z", "price": 2, "label": "x" } ] }""", "spans[1]", "Informe um número inteiro.")]
    [InlineData("""{ "name": "a", "span": { "from": 1 } }""", "span", "Informe o início, o preço e o rótulo.")]
    [InlineData("""{ "name": 123 }""", "name", "Valor inválido.")]
    [InlineData("""{ "name": "a", "spans": [ 5 ] }""", "spans[0]", "Informe um objeto com os campos do valor.")]
    [InlineData("{ nope", "", "O corpo da requisição não é um JSON válido.")]
    [InlineData("", "", "O corpo da requisição não é um JSON válido.")]
    public async Task ToError_ComCorpoInvalido_DevolveOCampoEATextoEmPortugues(string body, string field, string message)
    {
        var error = await MapFromTheRealFormatter(body);

        error.FieldErrors.Should().ContainKey(field);
        error.FieldErrors![field].Select(fieldError => fieldError.Message).Should().Contain(message);
    }

    [Theory]
    [InlineData("""{ "name": "a", "span": { "from": 1.5, "price": 2, "label": "x" } }""")]
    [InlineData("""{ "name": "a", "span": { "from": 1, "price": "abc", "label": "x" } }""")]
    [InlineData("""{ "name": 123 }""")]
    [InlineData("""{ "name": "a", "spans": [ { "from": "z", "price": 2, "label": "x" } ] }""")]
    [InlineData("{ nope")]
    [InlineData("")]
    public async Task ToError_ComCorpoInvalido_NaoVazaTextoDoFrameworkNemPosicao(string body)
    {
        var error = await MapFromTheRealFormatter(body);

        var texts = error.FieldErrors!.Values.SelectMany(errors => errors).Select(fieldError => fieldError.Message).Append(error.Message);
        texts.Should().NotContain(text => text.Contains("LineNumber") || text.Contains("Path:") || text.Contains("System.") || text.Contains("BytePosition"));
    }

    [Theory]
    [InlineData("""{ "name": "a", "span": { "from": 1.5, "price": 2, "label": "x" } }""")]
    [InlineData("""{ "name": "a", "span": { "from": 1, "price": "abc", "label": "x" } }""")]
    [InlineData("""{ "name": "a", "spans": [ { "from": "z", "price": 2, "label": "x" } ] }""")]
    public async Task ToError_ComErroEmParteDeValor_NaoDevolveChaveVazia(string body)
    {
        var error = await MapFromTheRealFormatter(body);

        error.FieldErrors!.Keys.Should().NotContain(string.Empty);
    }

    [Fact]
    public void ToError_ComTextoDeConversaoDoFramework_TrocaPeloTextoFixoNoCampo()
    {
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("$.name", "The JSON value could not be converted to System.String. Path: $.name | LineNumber: 0 | BytePositionInLine: 11.");

        var error = ModelStateErrorMapper.ToError(modelState);

        error.FieldErrors!["name"].Should().ContainSingle().Which.Message.Should().Be("Valor inválido.");
    }

    [Fact]
    public void ToError_ComErroDeSintaxeDoFramework_DevolveErroGeralSemOTextoOriginal()
    {
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("$", "'n' is an invalid start of a property name. Expected a '\"'. Path: $ | LineNumber: 0 | BytePositionInLine: 1.");

        var error = ModelStateErrorMapper.ToError(modelState);

        error.FieldErrors![string.Empty].Should().ContainSingle().Which.Message.Should().Be("O corpo da requisição não é um JSON válido.");
        error.Message.Should().Be("O corpo da requisição não é um JSON válido.");
    }

    [Fact]
    public void ToError_ComErroDeCorpoEOParametroObrigatorio_NaoDevolveAChaveDoParametro()
    {
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("command", "The command field is required.");
        modelState.AddModelError("$.duration", "Informe um número inteiro.");

        var error = ModelStateErrorMapper.ToError(modelState, ["command"]);

        error.FieldErrors!.Keys.Should().BeEquivalentTo(["duration"]);
    }

    [Fact]
    public void ToError_ComSoOParametroObrigatorio_DevolveOCorpoObrigatorioEmPortugues()
    {
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("command", "The command field is required.");

        var error = ModelStateErrorMapper.ToError(modelState, ["command"]);

        error.FieldErrors![string.Empty].Should().ContainSingle().Which.Message.Should().Be("O corpo da requisição é obrigatório.");
    }

    [Fact]
    public void ToError_ComChaveDeCampoIgualAoNomeDeOutroParametro_NaoEDescartada()
    {
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("command", "The command field is required.");
        modelState.AddModelError("name", "Valor inválido.");

        var error = ModelStateErrorMapper.ToError(modelState, ["body"]);

        error.FieldErrors!.Keys.Should().Contain("command");
    }

    [Fact]
    public void ToError_ComTextoNosso_MantemOTextoENaoOTroca()
    {
        var modelState = new ModelStateDictionary();
        modelState.AddModelError("$.span", "Informe o início, o preço e o rótulo.");

        var error = ModelStateErrorMapper.ToError(modelState);

        error.FieldErrors!["span"].Should().ContainSingle().Which.Message.Should().Be("Informe o início, o preço e o rótulo.");
    }

    [Fact]
    public void AddWireFormat_ComValorInvalidoNaQuery_UsaMensagemEmPortuguesSemEcoarOValor()
    {
        var services = new ServiceCollection();
        services.AddSingleton(TimeProvider.System);
        services.AddLogging();
        services.AddControllers().AddWireFormat();
        using var provider = services.BuildServiceProvider();

        var messages = provider.GetRequiredService<IOptions<MvcOptions>>().Value.ModelBindingMessageProvider;

        messages.AttemptedValueIsInvalidAccessor("abc", "Page").Should().Be("Valor inválido.");
        messages.ValueMustBeANumberAccessor("Page").Should().Be("Informe um número.");
        messages.ValueMustNotBeNullAccessor("Page").Should().Be("Valor inválido.");
        messages.MissingRequestBodyRequiredValueAccessor().Should().Be("O corpo da requisição é obrigatório.");
    }
}
