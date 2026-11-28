using FluentValidation;

namespace ServicesService.Application.Tags.CreateTag;

public sealed class CreateTagCommandValidator : AbstractValidator<CreateTagCommand>
{
    public CreateTagCommandValidator()
    {
        RuleFor(command => command.Name)
            .NotEmpty().WithMessage("O nome da etiqueta é obrigatório.")
            .MaximumLength(Tag.NameMaxLength)
            .WithMessage($"O nome da etiqueta deve ter no máximo {Tag.NameMaxLength} caracteres.");

        RuleFor(command => command.Color)
            .NotNull()
            .WithErrorCode("Tag.ColorRequired")
            .WithMessage("A cor da etiqueta é obrigatória.");

        RuleFor(command => command.Description)
            .MaximumLength(Tag.DescriptionMaxLength)
            .WithMessage($"A descrição da etiqueta deve ter no máximo {Tag.DescriptionMaxLength} caracteres.");
    }
}
