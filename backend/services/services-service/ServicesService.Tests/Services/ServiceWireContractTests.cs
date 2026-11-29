using System.Text.Json;
using Admin.SharedKernel;
using ServicesService.Application.Services;
using ServicesService.Application.Services.CreateService;

namespace ServicesService.Tests.Services;

public class ServiceWireContractTests
{
    private static readonly JsonSerializerOptions Options = new JsonSerializerOptions(JsonSerializerDefaults.Web)
        .AddValueObjectConverters(TimeProvider.System)
        .AddEnumNameConverter();

    private const string Body = """
        {
          "name": "Consulta",
          "duration": { "minMinutes": 30, "defaultMinutes": 50, "maxMinutes": 60 },
          "pricing": { "price": 100, "maxDiscountPercentage": 0 },
          "modality": { "attendsInPerson": true, "attendsOnline": false }
          @EXTRA
        }
        """;

    private static CreateServiceCommand Read(string extra = "") =>
        JsonSerializer.Deserialize<CreateServiceCommand>(Body.Replace("@EXTRA", extra), Options)!;

    [Fact]
    public void Corpo_ComDuracaoAninhada_LeAsTresPartes()
    {
        var command = Read();

        command.Duration.MinMinutes.Should().Be(30);
        command.Duration.DefaultMinutes.Should().Be(50);
        command.Duration.MaxMinutes.Should().Be(60);
    }

    [Fact]
    public void Corpo_SemPreparoNemIntervalo_NaoTrazScheduleBuffer()
    {
        Read().ScheduleBuffer.Should().BeNull();
    }

    [Fact]
    public void Corpo_ComPreparoEIntervalo_LeOsDois()
    {
        var command = Read(""","scheduleBuffer": { "beforeMinutes": 10, "afterMinutes": 5 }""");

        command.ScheduleBuffer!.BeforeMinutes.Should().Be(10);
        command.ScheduleBuffer.AfterMinutes.Should().Be(5);
    }

    [Fact]
    public void Corpo_ComApenasOPreparo_UsaZeroNoIntervalo()
    {
        var command = Read(""","scheduleBuffer": { "beforeMinutes": 10 }""");

        command.ScheduleBuffer!.AfterMinutes.Should().Be(0);
    }

    [Fact]
    public void Corpo_ComPreparoForaDoLimite_RecusaComAMensagemDoLimite()
    {
        var act = () => Read(""","scheduleBuffer": { "beforeMinutes": 121 }""");

        act.Should().Throw<JsonException>().WithMessage(ScheduleBuffer.BeforeInvalid);
    }

    [Fact]
    public void Corpo_SemOrientacoes_NaoTrazPatientGuidance()
    {
        Read().PatientGuidance.Should().BeNull();
    }

    [Fact]
    public void Corpo_ComOrientacoesAntesEDepois_LeAsDuas()
    {
        var command = Read(""","patientGuidance": { "before": "Venha em jejum.", "after": "Evite sol." }""");

        command.PatientGuidance!.Before.Should().Be("Venha em jejum.");
        command.PatientGuidance.After.Should().Be("Evite sol.");
    }

    [Fact]
    public void Corpo_ComApenasOrientacaoDeDepois_DeixaAntesNulo()
    {
        var command = Read(""","patientGuidance": { "after": "Evite sol." }""");

        command.PatientGuidance!.Before.Should().BeNull();
        command.PatientGuidance.After.Should().Be("Evite sol.");
    }

    [Fact]
    public void Corpo_ComOrientacaoAcimaDoLimite_RecusaComAMensagemDoLimite()
    {
        var act = () => Read($$"""
            ,"patientGuidance": { "before": "{{new string('x', PatientGuidance.MaxLength + 1)}}" }
            """);

        act.Should().Throw<JsonException>().WithMessage(PatientGuidance.BeforeTooLong);
    }

    [Fact]
    public void Corpo_ComDuracaoIncompleta_RecusaPedindoAsTres()
    {
        var act = () => JsonSerializer.Deserialize<CreateServiceCommand>(
            """{ "name": "Consulta", "duration": { "minMinutes": 30 }, "pricing": { "price": 1 }, "modality": { "attendsInPerson": true, "attendsOnline": false } }""",
            Options);

        act.Should().Throw<JsonException>().WithMessage(ServiceDuration.AllRequired);
    }

    [Fact]
    public void Resposta_SerializaDuracaoEPreparoEIntervaloComoObjetos()
    {
        var service = Service.Create(Guid.NewGuid(), 1, new ServiceData("Consulta", null, ServiceDuration.Create(30, 50, 60).Value, ScheduleBuffer.Create(10, 5).Value, Pricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly)).Value;

        var json = JsonSerializer.SerializeToElement(ServiceResponse.FromService(service, null, []), Options);

        json.GetProperty("duration").GetProperty("defaultMinutes").GetInt32().Should().Be(50);
        json.GetProperty("scheduleBuffer").GetProperty("beforeMinutes").GetInt32().Should().Be(10);
        json.GetProperty("scheduleBuffer").GetProperty("afterMinutes").GetInt32().Should().Be(5);
        json.TryGetProperty("durationMinutes", out _).Should().BeFalse();
    }

    [Fact]
    public void Resposta_SerializaAsOrientacoesComoObjetoComAntesEDepois()
    {
        var data = new ServiceData("Consulta", null, ServiceDuration.Create(30, 50, 60).Value, ScheduleBuffer.None, Pricing.Create(100m, 0m).Value, null, ServiceModality.InPersonOnly, PatientGuidance.Create("Jejum.", null).Value);
        var service = Service.Create(Guid.NewGuid(), 1, data).Value;

        var json = JsonSerializer.SerializeToElement(ServiceResponse.FromService(service, null, []), Options);

        json.GetProperty("patientGuidance").GetProperty("before").GetString().Should().Be("Jejum.");
        json.GetProperty("patientGuidance").GetProperty("after").ValueKind.Should().Be(JsonValueKind.Null);
        json.TryGetProperty("patientInstructions", out _).Should().BeFalse();
    }
}
