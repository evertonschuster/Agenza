using System.Diagnostics.CodeAnalysis;

namespace ServicesService.Domain.Entities;

// Name uniqueness per tenant is a cross-aggregate rule, enforced in the CreateService/UpdateService use cases via IServiceRepository, mirroring Tag.
// Category/Tag existence are likewise cross-aggregate rules enforced by the use cases, not here.
public class Service : TenantOwnedEntity
{
    public const int NameMaxLength = 80;
    public const int DescriptionMaxLength = 500;
    public const int PatientInstructionsMaxLength = 1000;
    public const int ReturnSuggestionMinDays = 1;
    public const int ReturnSuggestionMaxDays = 730;

    public static readonly DomainError ModalityRequired = new(
        "Service.ModalityRequired",
        "A modalidade do serviço é obrigatória.");

    public static readonly DomainError PatientInstructionsTooLong = new(
        "Service.PatientInstructionsTooLong",
        $"As orientações ao paciente devem ter no máximo {PatientInstructionsMaxLength} caracteres.");

    public static readonly DomainError ReturnSuggestionInvalid = new(
        "Service.ReturnSuggestionInvalid",
        $"O retorno sugerido deve ser entre {ReturnSuggestionMinDays} e {ReturnSuggestionMaxDays} dias.");

    public static readonly DomainError DurationRequired = new(
        "Service.DurationRequired",
        "A duração do serviço é obrigatória.");

    public static readonly DomainError BlockedTimeTooLong = new(
        "Service.BlockedTimeTooLong",
        $"A duração máxima somada ao tempo de preparo e ao intervalo não pode ultrapassar {ServiceDuration.MaxAllowedMinutes} minutos.");

    public static readonly DomainError AlreadyInactive = new(
        "Service.AlreadyInactive",
        "O serviço já está indisponível para agendamento.");

    public static readonly DomainError AlreadyActive = new(
        "Service.AlreadyActive",
        "O serviço já está disponível para agendamento.");

    public int Code { get; private set; }
    public ServiceStatus Status { get; private set; }
    public string Name { get; private set; }
    public string? Description { get; private set; }
    public ServiceDuration Duration { get; private set; }
    public ScheduleBuffer ScheduleBuffer { get; private set; }
    public decimal Price { get; private set; }
    public decimal MaxDiscountPercentage { get; private set; }
    public ServiceModality Modality { get; private set; }
    public string? PatientInstructions { get; private set; }
    // Only a suggestion for the patient and the team; null is a standalone service.
    public int? ReturnSuggestionDays { get; private set; }
    public Guid? CategoryId { get; private set; }
    public Category? Category { get; private set; }

    // The row's version as read: saving fails when the row changed since, so a copy loaded earlier cannot overwrite it.
    public uint Version { get; private set; }

    private readonly List<Tag> _tags = [];
    public IReadOnlyCollection<Tag> Tags => _tags;

    // EF Core materialization only.
    private Service()
    {
        Name = string.Empty;
        Modality = ServiceModality.InPersonOnly;
        ScheduleBuffer = ScheduleBuffer.None;
        Duration = null!;
    }

    private Service(Guid id, int code, ServiceData data)
        : base(id)
    {
        Code = code;
        Status = ServiceStatus.Active;
        Apply(data);
    }

    public static DomainResult<Service> Create(Guid id, int code, ServiceData data)
    {
        var validated = Validate(data);
        if (validated.IsFailure)
        {
            return DomainResult.Failure<Service>(validated.Error);
        }

        return DomainResult.Success(new Service(id, code, validated.Value));
    }

    public DomainResult Update(ServiceData data)
    {
        // Every new value is validated before anything is assigned, so a
        // later validation failure (e.g. an invalid discount) can never leave
        // the entity with some fields already overwritten and others not.
        var validated = Validate(data);
        if (validated.IsFailure)
        {
            return DomainResult.Failure(validated.Error);
        }

        Apply(validated.Value);

        return DomainResult.Success();
    }

    [MemberNotNull(nameof(Name), nameof(Duration), nameof(ScheduleBuffer), nameof(Modality))]
    private void Apply(ServiceData data)
    {
        CategoryId = data.CategoryId;
        Name = data.Name;
        Description = data.Description;
        Duration = data.Duration;
        ScheduleBuffer = data.ScheduleBuffer;
        Price = data.Price;
        MaxDiscountPercentage = data.MaxDiscountPercentage;
        Modality = data.Modality;
        PatientInstructions = data.PatientInstructions;
        ReturnSuggestionDays = data.ReturnSuggestionDays;
    }

    // "Tempo bloqueado": what a booking takes from the professional's schedule, preparation and interval included.
    public static int BlockedMinutes(int bookedMinutes, ScheduleBuffer buffer) =>
        buffer.BeforeMinutes + bookedMinutes + buffer.AfterMinutes;

    public static bool FitsInOneDay(ServiceDuration duration, ScheduleBuffer buffer) =>
        BlockedMinutes(duration.MaxMinutes, buffer) <= ServiceDuration.MaxAllowedMinutes;

    // Returns the data normalized (trimmed, blank as null) so Create and Update store the same thing.
    private static DomainResult<ServiceData> Validate(ServiceData data)
    {
        if (data.Duration is null)
        {
            return DomainResult.Failure<ServiceData>(DurationRequired);
        }

        var nameResult = ValidateName(data.Name);
        if (nameResult.IsFailure)
        {
            return DomainResult.Failure<ServiceData>(nameResult.Error);
        }

        var descriptionResult = ValidateDescription(data.Description);
        if (descriptionResult.IsFailure)
        {
            return DomainResult.Failure<ServiceData>(descriptionResult.Error);
        }

        var priceResult = ValidatePrice(data.Price);
        if (priceResult.IsFailure)
        {
            return DomainResult.Failure<ServiceData>(priceResult.Error);
        }

        var maxDiscountResult = ValidateMaxDiscountPercentage(data.MaxDiscountPercentage);
        if (maxDiscountResult.IsFailure)
        {
            return DomainResult.Failure<ServiceData>(maxDiscountResult.Error);
        }

        if (!FitsInOneDay(data.Duration, data.ScheduleBuffer))
        {
            return DomainResult.Failure<ServiceData>(BlockedTimeTooLong);
        }

        var instructionsResult = ValidatePatientInstructions(data.PatientInstructions);
        if (instructionsResult.IsFailure)
        {
            return DomainResult.Failure<ServiceData>(instructionsResult.Error);
        }

        var returnResult = ValidateReturnSuggestionDays(data.ReturnSuggestionDays);
        if (returnResult.IsFailure)
        {
            return DomainResult.Failure<ServiceData>(returnResult.Error);
        }

        return DomainResult.Success(data with
        {
            Name = nameResult.Value,
            Description = descriptionResult.Value,
            Price = priceResult.Value,
            MaxDiscountPercentage = maxDiscountResult.Value,
            PatientInstructions = instructionsResult.Value,
            ReturnSuggestionDays = returnResult.Value,
        });
    }

    public DomainResult Inactivate()
    {
        if (Status == ServiceStatus.Inactive)
        {
            return DomainResult.Failure(AlreadyInactive);
        }

        Status = ServiceStatus.Inactive;

        return DomainResult.Success();
    }

    public DomainResult Reactivate()
    {
        if (Status == ServiceStatus.Active)
        {
            return DomainResult.Failure(AlreadyActive);
        }

        Status = ServiceStatus.Active;

        return DomainResult.Success();
    }

    public void SetTags(IEnumerable<Tag> tags)
    {
        _tags.Clear();
        _tags.AddRange(tags);
    }

    private static DomainResult<string> ValidateName(string name)
    {
        var trimmed = name?.Trim() ?? string.Empty;

        if (trimmed.Length is 0 or > NameMaxLength)
        {
            return DomainResult.Failure<string>(new DomainError(
                "Service.Invalid",
                $"O nome do serviço é obrigatório e deve ter no máximo {NameMaxLength} caracteres."));
        }

        return DomainResult.Success(trimmed);
    }

    private static DomainResult<string?> ValidateDescription(string? description)
    {
        var trimmed = description?.Trim();

        if (string.IsNullOrEmpty(trimmed))
        {
            return DomainResult.Success<string?>(null);
        }

        if (trimmed.Length > DescriptionMaxLength)
        {
            return DomainResult.Failure<string?>(new DomainError(
                "Service.Invalid",
                $"A descrição do serviço deve ter no máximo {DescriptionMaxLength} caracteres."));
        }

        return DomainResult.Success<string?>(trimmed);
    }

    private static DomainResult<decimal> ValidatePrice(decimal price)
    {
        if (price < 0)
        {
            return DomainResult.Failure<decimal>(
                new DomainError("Service.Invalid", "O preço do serviço não pode ser negativo."));
        }

        return DomainResult.Success(price);
    }

    private static DomainResult<decimal> ValidateMaxDiscountPercentage(decimal maxDiscountPercentage)
    {
        if (maxDiscountPercentage < 0 || maxDiscountPercentage > 100)
        {
            return DomainResult.Failure<decimal>(
                new DomainError("Service.Invalid", "O desconto máximo do serviço deve ser entre 0 e 100."));
        }

        return DomainResult.Success(maxDiscountPercentage);
    }

    private static DomainResult<string?> ValidatePatientInstructions(string? instructions)
    {
        var trimmed = instructions?.Trim();

        if (string.IsNullOrEmpty(trimmed))
        {
            return DomainResult.Success<string?>(null);
        }

        if (trimmed.Length > PatientInstructionsMaxLength)
        {
            return DomainResult.Failure<string?>(PatientInstructionsTooLong);
        }

        return DomainResult.Success<string?>(trimmed);
    }

    private static DomainResult<int?> ValidateReturnSuggestionDays(int? days)
    {
        if (days is < ReturnSuggestionMinDays or > ReturnSuggestionMaxDays)
        {
            return DomainResult.Failure<int?>(ReturnSuggestionInvalid);
        }

        return DomainResult.Success(days);
    }
}
