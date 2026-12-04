using ServicesService.Tests.Clients;

namespace ServicesService.Tests.Appointments;

internal static class AppointmentTestData
{
    public static readonly DateTimeOffset Now = new(2026, 12, 4, 12, 0, 0, TimeSpan.Zero);

    public static readonly DateTimeOffset Tomorrow = new(2026, 12, 5, 17, 0, 0, TimeSpan.Zero);

    public static Client NewClient()
    {
        return Client.Create(ClientTestData.Data(), ClientTestData.Today).Value;
    }

    public static ServiceData ServiceDataOf(
        bool attendsInPerson = true,
        bool attendsOnline = false,
        int beforeMinutes = 10,
        int afterMinutes = 5,
        string name = "Limpeza de pele")
    {
        return new ServiceData(
            name,
            null,
            ServiceDuration.Create(30, 45, 60).Value,
            ScheduleBuffer.Create(beforeMinutes, afterMinutes).Value,
            Pricing.Create(120.00m, 15m).Value,
            null,
            ServiceModality.Create(attendsInPerson, attendsOnline).Value);
    }

    public static Service NewService(bool attendsInPerson = true, bool attendsOnline = false)
    {
        return Service.Create(Guid.NewGuid(), 1, ServiceDataOf(attendsInPerson, attendsOnline)).Value;
    }

    public static AppointmentData Data(
        Guid? clientId = null,
        Guid? serviceId = null,
        DateTimeOffset? startsAt = null,
        AppointmentModality modality = AppointmentModality.InPerson,
        AdministrativeNotes? notes = null)
    {
        return new AppointmentData(
            clientId ?? Guid.NewGuid(),
            serviceId ?? Guid.NewGuid(),
            startsAt ?? Tomorrow,
            modality,
            BookedDuration.Create(30, 45, 60).Value,
            BookedBuffer.Create(10, 5).Value,
            Pricing.Create(120.00m, 15m).Value,
            notes);
    }

    public static Appointment NewAppointment(
        Guid? clientId = null,
        Guid? serviceId = null,
        DateTimeOffset? startsAt = null)
    {
        return Appointment.Create(Data(clientId, serviceId, startsAt), Now).Value;
    }
}
