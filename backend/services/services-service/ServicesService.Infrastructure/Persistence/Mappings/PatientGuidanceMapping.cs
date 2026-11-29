using Admin.SharedKernel.EntityFrameworkCore;

namespace ServicesService.Infrastructure.Persistence.Mappings;

internal sealed class PatientGuidanceMapping : IObjectValueObjectMapping<PatientGuidance>
{
    public void Configure(ObjectValueObjectBuilder<PatientGuidance> builder) => builder
        .HasMaxLength(guidance => guidance.Before, PatientGuidance.MaxLength)
        .HasMaxLength(guidance => guidance.After, PatientGuidance.MaxLength);
}
