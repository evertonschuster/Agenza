using System.ComponentModel;
using Admin.SharedKernel;

namespace ServicesService.Application.Services.GetServiceById;

public sealed record GetServiceByIdQuery(
    [property: Description("ID do serviço em formato UUID. Use o valor do campo id do serviço, não o código.")]
    Guid ServiceId) : IQuery<ServiceResponse>;
