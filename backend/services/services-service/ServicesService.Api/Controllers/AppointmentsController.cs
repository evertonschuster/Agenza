using Admin.SharedKernel;
using Admin.SharedKernel.AspNetCore;
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using ServicesService.Application.Appointments;
using ServicesService.Application.Appointments.CheckAppointmentOverlap;
using ServicesService.Application.Appointments.CreateAppointment;
using ServicesService.Application.Appointments.GetAppointmentById;

namespace ServicesService.Api.Controllers;

[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/appointments")]
public class AppointmentsController : AgenzaControllerBase
{
    private const long MaxRequestBodyBytes = 16 * 1024;

    private readonly IDispatcher _dispatcher;

    public AppointmentsController(IDispatcher dispatcher)
    {
        _dispatcher = dispatcher;
    }

    [HttpPost]
    [RequestSizeLimit(MaxRequestBodyBytes)]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(CreateAppointmentCommand command, CancellationToken cancellationToken)
    {
        var result = await _dispatcher.Send(command, cancellationToken);
        return result.ToActionResult(this, appointment => Created($"/api/v1/appointments/{appointment.Id}", appointment));
    }

    [HttpGet("overlaps")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<AppointmentOverlapResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CheckOverlap(
        [FromQuery] CheckAppointmentOverlapQuery query,
        CancellationToken cancellationToken)
    {
        var result = await _dispatcher.Query(query, cancellationToken);
        return result.ToActionResult(this, overlaps => Ok(overlaps));
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(Guid id, CancellationToken cancellationToken)
    {
        var result = await _dispatcher.Query(new GetAppointmentByIdQuery(id), cancellationToken);
        return result.ToActionResult(this, appointment => Ok(appointment));
    }
}
