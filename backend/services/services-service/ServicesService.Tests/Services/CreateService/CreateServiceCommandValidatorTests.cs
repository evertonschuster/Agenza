using ServicesService.Application.Services.CreateService;

namespace ServicesService.Tests.Services.CreateService;

public class CreateServiceCommandValidatorTests
{
    private readonly CreateServiceCommandValidator _validator = new();

    private static CreateServiceCommand ValidCommand() =>
        new("Haircut", "Note", ServiceDuration.Create(15, 30, 60).Value, 45.50m, 10m, null, null, ServiceModality.InPersonOnly);

    [Fact]
    public async Task Validate_WithValidCommand_Passes()
    {
        (await _validator.ValidateAsync(ValidCommand(), TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_SemModalidade_Falha()
    {
        var result = await _validator.ValidateAsync(ValidCommand() with { Modality = null! }, TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(CreateServiceCommand.Modality)
            && error.ErrorCode == "Service.ModalityRequired"
            && error.ErrorMessage == "A modalidade do serviço é obrigatória.");
    }

    [Fact]
    public async Task Validate_WithEmptyName_Fails()
    {
        (await _validator.ValidateAsync(ValidCommand() with { Name = "" }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithNameOverMaxLength_Fails()
    {
        var name = new string('x', Service.NameMaxLength + 1);

        (await _validator.ValidateAsync(ValidCommand() with { Name = name }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithDescriptionOverMaxLength_Fails()
    {
        var description = new string('x', Service.DescriptionMaxLength + 1);

        (await _validator.ValidateAsync(ValidCommand() with { Description = description }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithNegativePrice_Fails()
    {
        (await _validator.ValidateAsync(ValidCommand() with { Price = -0.01m }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithPriceExceedingPrecision_Fails()
    {
        (await _validator.ValidateAsync(ValidCommand() with { Price = 123456789.12m }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithPriceExceedingScale_Fails()
    {
        (await _validator.ValidateAsync(ValidCommand() with { Price = 45.123m }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Theory]
    [InlineData(-0.01)]
    [InlineData(100.01)]
    public async Task Validate_WithMaxDiscountPercentageOutsideRange_Fails(double maxDiscountPercentage)
    {
        (await _validator.ValidateAsync(ValidCommand() with { MaxDiscountPercentage = (decimal)maxDiscountPercentage }, TestContext.Current.CancellationToken))
            .IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithMaxDiscountPercentageExceedingScale_Fails()
    {
        (await _validator.ValidateAsync(ValidCommand() with { MaxDiscountPercentage = 12.345m }, TestContext.Current.CancellationToken)).IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithNoTagIds_Passes()
    {
        (await _validator.ValidateAsync(ValidCommand() with { TagIds = null }, TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_WithEmptyTagIds_Passes()
    {
        (await _validator.ValidateAsync(ValidCommand() with { TagIds = [] }, TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_WithMultipleDistinctTagIds_Passes()
    {
        (await _validator.ValidateAsync(ValidCommand() with { TagIds = [Guid.NewGuid(), Guid.NewGuid()] }, TestContext.Current.CancellationToken))
            .IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_WithDuplicateTagIds_Fails()
    {
        var duplicateId = Guid.NewGuid();

        (await _validator.ValidateAsync(ValidCommand() with { TagIds = [duplicateId, duplicateId] }, TestContext.Current.CancellationToken))
            .IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_ComOrientacoesNoLimite_Passa()
    {
        var command = ValidCommand() with { PatientInstructions = new string('x', Service.PatientInstructionsMaxLength) };

        (await _validator.ValidateAsync(command, TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_ComOrientacoesAcimaDoLimite_FalhaNoCampo()
    {
        var command = ValidCommand() with { PatientInstructions = new string('x', Service.PatientInstructionsMaxLength + 1) };

        var result = await _validator.ValidateAsync(command, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(CreateServiceCommand.PatientInstructions)
            && error.ErrorCode == "Service.PatientInstructionsTooLong"
            && error.ErrorMessage == "As orientações ao paciente devem ter no máximo 1000 caracteres.");
    }

    [Theory]
    [InlineData(1)]
    [InlineData(730)]
    public async Task Validate_ComRetornoNosLimites_Passa(int days)
    {
        var command = ValidCommand() with { ReturnSuggestionDays = days };

        (await _validator.ValidateAsync(command, TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(731)]
    public async Task Validate_ComRetornoForaDoLimite_FalhaNoCampo(int days)
    {
        var command = ValidCommand() with { ReturnSuggestionDays = days };

        var result = await _validator.ValidateAsync(command, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(CreateServiceCommand.ReturnSuggestionDays)
            && error.ErrorCode == "Service.ReturnSuggestionInvalid"
            && error.ErrorMessage == "O retorno sugerido deve ser entre 1 e 730 dias.");
    }

    [Fact]
    public async Task Validate_SemDuracao_FalhaNoCampoDuration()
    {
        var result = await _validator.ValidateAsync(ValidCommand() with { Duration = null! }, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(CreateServiceCommand.Duration)
            && error.ErrorCode == "Service.DurationRequired"
            && error.ErrorMessage == "A duração do serviço é obrigatória.");
    }

    [Fact]
    public async Task Validate_ComDuracaoMaximaMaisPreparoEIntervaloNoLimiteDeUmDia_Passa()
    {
        var command = ValidCommand() with
        {
            Duration = ServiceDuration.Create(15, 30, 1320).Value,
            ScheduleBuffer = ScheduleBuffer.Create(60, 60).Value,
        };

        (await _validator.ValidateAsync(command, TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_ComDuracaoMaximaMaisPreparoEIntervaloAcimaDeUmDia_FalhaNoCampoScheduleBuffer()
    {
        var command = ValidCommand() with
        {
            Duration = ServiceDuration.Create(15, 30, 1440).Value,
            ScheduleBuffer = ScheduleBuffer.Create(1, 0).Value,
        };

        var result = await _validator.ValidateAsync(command, TestContext.Current.CancellationToken);

        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(CreateServiceCommand.ScheduleBuffer)
            && error.ErrorCode == "Service.BlockedTimeTooLong"
            && error.ErrorMessage.Contains("1440"));
    }

    [Fact]
    public async Task Validate_SemPreparoNemIntervalo_UsaZeroNaSoma()
    {
        var command = ValidCommand() with { Duration = ServiceDuration.Create(15, 30, 1440).Value, ScheduleBuffer = null };

        (await _validator.ValidateAsync(command, TestContext.Current.CancellationToken)).IsValid.Should().BeTrue();
    }
}
