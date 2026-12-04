namespace ServicesService.Domain.Appointments;

public sealed record AppointmentData(
    Guid ClientId,
    Guid ServiceId,
    DateTimeOffset StartsAt,
    AppointmentModality Modality,
    BookedDuration Duration,
    BookedBuffer Buffer,
    Pricing Pricing,
    AdministrativeNotes? Notes = null);
