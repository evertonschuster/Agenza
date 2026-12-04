namespace ServicesService.Domain.Appointments;

// Client and service state (existence, active) and overlap with other appointments are handler rules; this root
// only guards what it can see: its own time window and the shape of what was frozen at booking.
public class Appointment : TenantOwnedEntity
{
    public const int MaxDistanceYears = 5;

    public static readonly DomainError StartsAtOutOfRange = new(
        "Appointment.StartsAtOutOfRange",
        $"O horário do agendamento deve estar a até {MaxDistanceYears} anos do passado ou do futuro.");

    public static readonly DomainError ModalityInvalid = new(
        "Appointment.ModalityInvalid",
        "A modalidade do agendamento deve ser presencial ou online.");

    public static readonly DomainError ModalityRequired = new(
        "Appointment.ModalityRequired",
        "Escolha entre presencial e online para este serviço.");

    public static readonly DomainError ModalityNotOffered = new(
        "Appointment.ModalityNotOffered",
        "O serviço não é atendido na modalidade escolhida.");

    public Guid ClientId { get; private set; }
    public Guid ServiceId { get; private set; }
    public DateTimeOffset StartsAt { get; private set; }
    public AppointmentModality Modality { get; private set; }
    public AppointmentStatus Status { get; private set; }
    public BookedDuration Duration { get; private set; }
    public BookedBuffer Buffer { get; private set; }
    public Pricing Pricing { get; private set; }
    public AdministrativeNotes? Notes { get; private set; }

    // What the appointment takes from the agenda, preparation and interval included: the overlap check compares these.
    public DateTimeOffset BlockedFrom { get; private set; }
    public DateTimeOffset BlockedUntil { get; private set; }

    public DateTimeOffset EndsAt => StartsAt.AddMinutes(Duration.DefaultMinutes);

    private Appointment()
    {
        Duration = null!;
        Buffer = null!;
        Pricing = null!;
    }

    private Appointment(Guid id, AppointmentData data, DateTimeOffset startsAt)
        : base(id)
    {
        ClientId = data.ClientId;
        ServiceId = data.ServiceId;
        StartsAt = startsAt;
        Modality = data.Modality;
        Status = AppointmentStatus.Scheduled;
        Duration = data.Duration;
        Buffer = data.Buffer;
        Pricing = data.Pricing;
        Notes = data.Notes;
        BlockedFrom = BlockedFromFor(startsAt, data.Buffer.BeforeMinutes);
        BlockedUntil = BlockedUntilFor(startsAt, data.Duration.DefaultMinutes, data.Buffer.AfterMinutes);
    }

    public static DomainResult<Appointment> Create(AppointmentData data, DateTimeOffset now)
    {
        var startsAt = data.StartsAt.ToUniversalTime();
        if (!IsWithinReach(startsAt, now))
        {
            return DomainResult.Failure<Appointment>(StartsAtOutOfRange);
        }

        if (!Enum.IsDefined(data.Modality))
        {
            return DomainResult.Failure<Appointment>(ModalityInvalid);
        }

        return DomainResult.Success(new Appointment(Guid.CreateVersion7(), data, startsAt));
    }

    public static bool IsWithinReach(DateTimeOffset startsAt, DateTimeOffset now)
    {
        return startsAt >= now.AddYears(-MaxDistanceYears) && startsAt <= now.AddYears(MaxDistanceYears);
    }

    public static DateTimeOffset BlockedFromFor(DateTimeOffset startsAt, int beforeMinutes)
    {
        return startsAt.AddMinutes(-beforeMinutes);
    }

    public static DateTimeOffset BlockedUntilFor(DateTimeOffset startsAt, int defaultMinutes, int afterMinutes)
    {
        return startsAt.AddMinutes(defaultMinutes + afterMinutes);
    }

    // The modality a booking takes, from what the service offers and what was asked; a service that offers one format
    // fixes it, one that offers both needs the choice.
    public static DomainResult<AppointmentModality> ResolveModality(
        bool serviceAttendsInPerson,
        bool serviceAttendsOnline,
        AppointmentModality? requested)
    {
        if (serviceAttendsInPerson && serviceAttendsOnline)
        {
            if (requested is null)
            {
                return DomainResult.Failure<AppointmentModality>(ModalityRequired);
            }

            return DomainResult.Success(requested.Value);
        }

        var offered = serviceAttendsInPerson ? AppointmentModality.InPerson : AppointmentModality.Online;
        if (requested is { } chosen && chosen != offered)
        {
            return DomainResult.Failure<AppointmentModality>(ModalityNotOffered);
        }

        return DomainResult.Success(offered);
    }
}
