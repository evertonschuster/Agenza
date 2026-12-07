using FluentValidation;
using ServicesService.Application.Abstractions;

namespace ServicesService.Tests;

public class DomainErrorValidationExtensionsTests
{
    private static readonly DomainError Error = new("Test.Invalid", "Valor inválido.");

    private sealed class Validator : AbstractValidator<int>
    {
        public Validator()
        {
            RuleFor(value => value)
                .GreaterThan(0)
                .WithDomainError(Error);
        }
    }

    [Fact]
    public async Task WithDomainError_UsaOCodigoEAMensagemDoErro()
    {
        var result = await new Validator().ValidateAsync(0, TestContext.Current.CancellationToken);

        var failure = result.Errors.Should().ContainSingle().Subject;
        failure.ErrorCode.Should().Be(Error.Code);
        failure.ErrorMessage.Should().Be(Error.Message);
    }
}
