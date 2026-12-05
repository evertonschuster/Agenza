namespace ServicesService.Domain.Appointments;

public class Appointment : TenantOwnedEntity
{
    public const int MaxDistanceYears = 5;

    public static readonly DomainError StartsAtOutOfRange = new("Appointment.StartsAtOutOfRange", $"O horário do agendamento deve estar a até {MaxDistanceYears} anos do passado ou do futuro.");

    public static readonly DomainError DurationInvalid = new("Appointment.DurationInvalid", "A duração do agendamento deve ser de pelo menos 1 minuto.");

    public static readonly DomainError ModalityInvalid = new("Appointment.ModalityInvalid", "A modalidade do agendamento deve ser presencial ou online.");

    public static readonly DomainError ModalityRequired = new("Appointment.ModalityRequired", "Escolha entre presencial e online para este serviço.");

    public static readonly DomainError ModalityNotOffered = new("Appointment.ModalityNotOffered", "O serviço não é atendido na modalidade escolhida.");

    public int Code { get; private set; }
    public Guid ClientId { get; private set; }
    public Guid ServiceId { get; private set; }
    public DateTimeOffset StartsAt { get; private set; }
    public DateTimeOffset EndsAt { get; private set; }
    public AppointmentModality Modality { get; private set; }
    public AppointmentStatus Status { get; private set; }
    public ScheduleBuffer ScheduleBuffer { get; private set; }
    public Pricing Pricing { get; private set; }
    public AdministrativeNotes? Notes { get; private set; }

    private Appointment()
    {
        ScheduleBuffer = null!;
        Pricing = null!;
    }

    private Appointment(Guid id, int code, AppointmentData data, DateTimeOffset startsAt)
        : base(id)
    {
        Code = code;
        ClientId = data.ClientId;
        ServiceId = data.ServiceId;
        StartsAt = startsAt;
        EndsAt = startsAt.AddMinutes(data.DurationMinutes);
        Modality = data.Modality;
        Status = AppointmentStatus.Scheduled;
        ScheduleBuffer = data.ScheduleBuffer;
        Pricing = data.Pricing;
        Notes = data.Notes;
    }

    public static DomainResult<Appointment> Create(int code, AppointmentData data, DateTimeOffset now)
    {
        var startsAt = data.StartsAt.ToUniversalTime();
        if (!IsWithinReach(startsAt, now))
        {
            return DomainResult.Failure<Appointment>(StartsAtOutOfRange);
        }

        if (data.DurationMinutes < 1)
        {
            return DomainResult.Failure<Appointment>(DurationInvalid);
        }

        if (!Enum.IsDefined(data.Modality))
        {
            return DomainResult.Failure<Appointment>(ModalityInvalid);
        }

        return DomainResult.Success(new Appointment(Guid.CreateVersion7(), code, data, startsAt));
    }

    public static bool IsWithinReach(DateTimeOffset startsAt, DateTimeOffset now)
    {
        return startsAt >= now.AddYears(-MaxDistanceYears) && startsAt <= now.AddYears(MaxDistanceYears);
    }

    public static DomainResult<AppointmentModality> ResolveModality(bool serviceAttendsInPerson, bool serviceAttendsOnline, AppointmentModality? requested)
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
