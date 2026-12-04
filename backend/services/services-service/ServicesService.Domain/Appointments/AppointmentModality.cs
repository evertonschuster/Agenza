namespace ServicesService.Domain.Appointments;

// The format an appointment is actually held in; "both" is a service's offer, never an appointment's choice.
public enum AppointmentModality
{
    InPerson = 1,
    Online = 2,
}
