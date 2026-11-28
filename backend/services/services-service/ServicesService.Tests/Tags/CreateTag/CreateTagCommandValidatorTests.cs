using ServicesService.Application.Tags.CreateTag;

namespace ServicesService.Tests.Tags.CreateTag;

public class CreateTagCommandValidatorTests
{
    private readonly CreateTagCommandValidator _validator = new();

    [Fact]
    public async Task Validate_WithValidCommand_Passes()
    {
        var result = await _validator.ValidateAsync(new CreateTagCommand("VIP", TagColor.Create("#0d9488").Value, "Note"), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_WithEmptyName_Fails()
    {
        var result = await _validator.ValidateAsync(new CreateTagCommand("", TagColor.Create("#0d9488").Value, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithNameOverMaxLength_Fails()
    {
        var name = new string('x', 41);

        var result = await _validator.ValidateAsync(new CreateTagCommand(name, TagColor.Create("#0d9488").Value, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithoutColor_Fails()
    {
        var result = await _validator.ValidateAsync(new CreateTagCommand("VIP", null!, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(CreateTagCommand.Color) && error.ErrorCode == "Tag.ColorRequired");
    }

    [Fact]
    public async Task Validate_WithDescriptionOverMaxLength_Fails()
    {
        var description = new string('x', 201);

        var result = await _validator.ValidateAsync(new CreateTagCommand("VIP", TagColor.Create("#0d9488").Value, description), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
    }
}
