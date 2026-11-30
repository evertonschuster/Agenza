using ServicesService.Application.Services.GetServiceById;

namespace ServicesService.Tests.Services.GetServiceById;

public sealed class GetServiceByIdQueryValidatorTests
{
    [Fact]
    public async Task Consulta_ComIdValido_Aceita()
    {
        var result = await new GetServiceByIdQueryValidator().ValidateAsync(
            new GetServiceByIdQuery(Guid.NewGuid()), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Consulta_ComIdVazio_RecusaComCodigoECampoDoServico()
    {
        var result = await new GetServiceByIdQueryValidator().ValidateAsync(
            new GetServiceByIdQuery(Guid.Empty), TestContext.Current.CancellationToken);

        var error = result.Errors.Should().ContainSingle().Subject;
        error.PropertyName.Should().Be(nameof(GetServiceByIdQuery.ServiceId));
        error.ErrorCode.Should().Be("Service.IdRequired");
    }
}
