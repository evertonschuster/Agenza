using ServicesService.Application.Tags.UpdateTag;

namespace ServicesService.Tests.Tags.UpdateTag;

public class UpdateTagCommandValidatorTests
{
    private readonly UpdateTagCommandValidator _validator = new();
    private readonly Guid _tagId = Guid.NewGuid();

    [Fact]
    public async Task Validate_WithValidCommand_Passes()
    {
        var result = await _validator.ValidateAsync(new UpdateTagCommand(_tagId, "Returning", TagColor.Create("#0d9488").Value, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public async Task Validate_WithEmptyTagId_Fails()
    {
        var result = await _validator.ValidateAsync(new UpdateTagCommand(Guid.Empty, "VIP", TagColor.Create("#0d9488").Value, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithEmptyName_Fails()
    {
        var result = await _validator.ValidateAsync(new UpdateTagCommand(_tagId, "", TagColor.Create("#0d9488").Value, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validate_WithoutColor_Fails()
    {
        var result = await _validator.ValidateAsync(new UpdateTagCommand(_tagId, "VIP", null!, null), TestContext.Current.CancellationToken);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().ContainSingle(error => error.PropertyName == nameof(UpdateTagCommand.Color) && error.ErrorCode == "Tag.ColorRequired");
    }
}
