namespace ServicesService.Domain.Entities;

// Name uniqueness per tenant is a cross-aggregate rule, enforced in the CreateService/UpdateService use cases via IServiceRepository, mirroring Tag.
// Category/Tag existence are likewise cross-aggregate rules enforced by the use cases, not here.
public class Service : TenantOwnedEntity
{
    public const int NameMaxLength = 80;
    public const int DescriptionMaxLength = 500;

    public static readonly DomainError ModalityRequired = new(
        "Service.ModalityRequired",
        "A modalidade do serviço é obrigatória.");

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
    public int DurationMinutes { get; private set; }
    public int MinDurationMinutes { get; private set; }
    public int MaxDurationMinutes { get; private set; }
    public decimal Price { get; private set; }
    public decimal MaxDiscountPercentage { get; private set; }
    public ServiceModality Modality { get; private set; }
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
    }

    private Service(
        Guid id,
        string name,
        string? description,
        DurationRange duration,
        decimal price,
        decimal maxDiscountPercentage,
        ServiceModality modality,
        Guid? categoryId,
        int code)
        : base(id)
    {
        Code = code;
        Modality = modality;
        Status = ServiceStatus.Active;
        CategoryId = categoryId;
        Name = name;
        Description = description;
        MinDurationMinutes = duration.MinDurationMinutes;
        DurationMinutes = duration.DurationMinutes;
        MaxDurationMinutes = duration.MaxDurationMinutes;
        Price = price;
        MaxDiscountPercentage = maxDiscountPercentage;
    }

    public static DomainResult<Service> Create(
        Guid id,
        string name,
        string? description,
        DurationRange duration,
        decimal price,
        decimal maxDiscountPercentage,
        Guid? categoryId,
        int code,
        ServiceModality modality)
    {
        var nameResult = ValidateName(name);
        if (nameResult.IsFailure)
        {
            return DomainResult.Failure<Service>(nameResult.Error);
        }

        var descriptionResult = ValidateDescription(description);
        if (descriptionResult.IsFailure)
        {
            return DomainResult.Failure<Service>(descriptionResult.Error);
        }

        var priceResult = ValidatePrice(price);
        if (priceResult.IsFailure)
        {
            return DomainResult.Failure<Service>(priceResult.Error);
        }

        var maxDiscountResult = ValidateMaxDiscountPercentage(maxDiscountPercentage);
        if (maxDiscountResult.IsFailure)
        {
            return DomainResult.Failure<Service>(maxDiscountResult.Error);
        }

        return DomainResult.Success(new Service(
            id,
            nameResult.Value,
            descriptionResult.Value,
            duration,
            priceResult.Value,
            maxDiscountResult.Value,
            modality,
            categoryId,
            code));
    }

    public DomainResult Update(
        string name,
        string? description,
        DurationRange duration,
        decimal price,
        decimal maxDiscountPercentage,
        Guid? categoryId,
        ServiceModality modality)
    {
        // Every new value is validated before anything is assigned, so a
        // later validation failure (e.g. an invalid discount) can never leave
        // the entity with some fields already overwritten and others not.
        var nameResult = ValidateName(name);
        if (nameResult.IsFailure)
        {
            return DomainResult.Failure(nameResult.Error);
        }

        var descriptionResult = ValidateDescription(description);
        if (descriptionResult.IsFailure)
        {
            return DomainResult.Failure(descriptionResult.Error);
        }

        var priceResult = ValidatePrice(price);
        if (priceResult.IsFailure)
        {
            return DomainResult.Failure(priceResult.Error);
        }

        var maxDiscountResult = ValidateMaxDiscountPercentage(maxDiscountPercentage);
        if (maxDiscountResult.IsFailure)
        {
            return DomainResult.Failure(maxDiscountResult.Error);
        }

        CategoryId = categoryId;
        Name = nameResult.Value;
        Description = descriptionResult.Value;
        MinDurationMinutes = duration.MinDurationMinutes;
        DurationMinutes = duration.DurationMinutes;
        MaxDurationMinutes = duration.MaxDurationMinutes;
        Price = priceResult.Value;
        MaxDiscountPercentage = maxDiscountResult.Value;

        Modality = modality;

        return DomainResult.Success();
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

    // Response-only: the aggregate is never added with a category attached, which EF would try to insert.
    public void SetCategory(Category? category)
    {
        CategoryId = category?.Id;
        Category = category;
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
}
