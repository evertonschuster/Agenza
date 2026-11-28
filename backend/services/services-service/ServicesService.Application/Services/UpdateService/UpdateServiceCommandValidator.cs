using FluentValidation;

namespace ServicesService.Application.Services.UpdateService;

public sealed class UpdateServiceCommandValidator : AbstractValidator<UpdateServiceCommand>
{
    public UpdateServiceCommandValidator()
    {
        RuleFor(command => command.ServiceId)
            .NotEmpty().WithMessage("O id do serviço é obrigatório.");

        RuleFor(command => command.Name)
            .NotEmpty().WithMessage("O nome do serviço é obrigatório.")
            .MaximumLength(Service.NameMaxLength)
            .WithMessage($"O nome do serviço deve ter no máximo {Service.NameMaxLength} caracteres.");

        RuleFor(command => command.Description)
            .MaximumLength(Service.DescriptionMaxLength)
            .WithMessage($"A descrição do serviço deve ter no máximo {Service.DescriptionMaxLength} caracteres.");

        RuleFor(command => command.PatientInstructions)
            .Must(instructions => instructions is null || instructions.Trim().Length <= Service.PatientInstructionsMaxLength)
            .WithErrorCode(Service.PatientInstructionsTooLong.Code)
            .WithMessage(Service.PatientInstructionsTooLong.Message);

        RuleFor(command => command.MinDurationMinutes)
            .GreaterThanOrEqualTo(DurationRange.MinAllowedMinutes)
            .WithMessage($"A duração mínima do serviço deve ser de pelo menos {DurationRange.MinAllowedMinutes} minuto.");

        RuleFor(command => command.MaxDurationMinutes)
            .LessThanOrEqualTo(DurationRange.MaxAllowedMinutes)
            .WithMessage(
                $"A duração máxima do serviço não pode ultrapassar {DurationRange.MaxAllowedMinutes} minutos.");

        RuleFor(command => command)
            .Must(command => command.MinDurationMinutes <= command.MaxDurationMinutes)
            .WithMessage("A duração mínima do serviço não pode ser maior que a duração máxima.")
            .OverridePropertyName(nameof(UpdateServiceCommand.MaxDurationMinutes));

        RuleFor(command => command)
            .Must(command => command.DurationMinutes >= command.MinDurationMinutes
                && command.DurationMinutes <= command.MaxDurationMinutes)
            .WithMessage("A duração do serviço deve estar entre a duração mínima e a duração máxima.")
            .OverridePropertyName(nameof(UpdateServiceCommand.DurationMinutes));

        RuleFor(command => command.Price)
            .GreaterThanOrEqualTo(0).WithMessage("O preço do serviço não pode ser negativo.")
            .PrecisionScale(10, 2, ignoreTrailingZeros: true)
            .WithMessage("O preço deve ter no máximo 8 dígitos inteiros e 2 casas decimais.");

        RuleFor(command => command.MaxDiscountPercentage)
            .InclusiveBetween(0, 100)
            .WithMessage("O desconto máximo do serviço deve ser entre 0 e 100.")
            .PrecisionScale(5, 2, ignoreTrailingZeros: true)
            .WithMessage("O desconto máximo deve ter no máximo 3 dígitos inteiros e 2 casas decimais.");

        RuleFor(command => command.TagIds)
            .Must(tagIds => tagIds is null || tagIds.Distinct().Count() == tagIds.Count)
            .WithMessage("A lista de etiquetas não pode conter ids duplicados.");

        RuleFor(command => command.Modality)
            .NotNull()
            .WithErrorCode(Service.ModalityRequired.Code)
            .WithMessage(Service.ModalityRequired.Message);

        RuleFor(command => command.ReturnSuggestionDays)
            .InclusiveBetween(Service.ReturnSuggestionMinDays, Service.ReturnSuggestionMaxDays)
            .When(command => command.ReturnSuggestionDays is not null)
            .WithErrorCode(Service.ReturnSuggestionInvalid.Code)
            .WithMessage(Service.ReturnSuggestionInvalid.Message);
    }
}
