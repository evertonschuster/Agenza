using System.Text.Json;
using Admin.SharedKernel;
using ServicesService.Application.Appointments.CreateAppointment;

namespace ServicesService.Tests.Appointments;

public class AppointmentWireContractTests
{
    private static readonly JsonSerializerOptions Options = new JsonSerializerOptions(JsonSerializerDefaults.Web)
        .AddValueObjectConverters(TimeProvider.System)
        .AddEnumNameConverter();

    private static CreateAppointmentCommand Read(string extra = "")
    {
        var json = $$"""
            {
              "clientId": "0198a000-0000-7000-8000-000000000001",
              "serviceId": "0198a000-0000-7000-8000-000000000002",
              "startsAt": "2027-06-10T14:00:00-03:00"{{extra}}
            }
            """;

        return JsonSerializer.Deserialize<CreateAppointmentCommand>(json, Options)!;
    }

    [Fact]
    public void Comando_ComOffsetNoHorario_LeOMesmoInstante()
    {
        var command = Read();

        command.StartsAt.Should().Be(new DateTimeOffset(2027, 6, 10, 17, 0, 0, TimeSpan.Zero));
    }

    [Theory]
    [InlineData("inPerson", AppointmentModality.InPerson)]
    [InlineData("online", AppointmentModality.Online)]
    public void Comando_ComModalidadeTextual_MapeiaAModalidade(string raw, AppointmentModality expected)
    {
        var command = Read($$""", "modality": "{{raw}}" """);

        command.Modality.Should().Be(expected);
    }

    [Theory]
    [InlineData("")]
    [InlineData(""", "modality": null""")]
    public void Comando_SemModalidadeOuComNull_DeixaAEscolhaParaOServico(string extra)
    {
        Read(extra).Modality.Should().BeNull();
    }

    [Theory]
    [InlineData(""", "modality": "hybrid" """)]
    [InlineData(""", "modality": 1 """)]
    public void Comando_ComModalidadeDesconhecidaOuNumerica_Recusa(string extra)
    {
        var act = () => Read(extra);

        act.Should().Throw<JsonException>();
    }

    [Fact]
    public void Comando_ComObservacao_GuardaOTextoSemEspacosNasPontas()
    {
        var command = Read(""", "notes": "  Encaixe a pedido.  " """);

        command.Notes!.Value.Should().Be("Encaixe a pedido.");
    }

    [Fact]
    public void Comando_ComObservacaoMaiorQueOLimite_Recusa()
    {
        var act = () => Read($$""", "notes": "{{new string('a', 501)}}" """);

        act.Should().Throw<JsonException>();
    }
}
