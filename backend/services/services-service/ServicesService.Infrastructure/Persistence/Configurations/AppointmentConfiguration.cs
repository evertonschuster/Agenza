using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ServicesService.Infrastructure.Persistence.Configurations;

public class AppointmentConfiguration : IEntityTypeConfiguration<Appointment>
{
    public void Configure(EntityTypeBuilder<Appointment> builder)
    {
        var statuses = string.Join(", ", Enum.GetNames<AppointmentStatus>().Select(status => $"'{status}'"));
        var modalities = string.Join(", ", Enum.GetNames<AppointmentModality>().Select(modality => $"'{modality}'"));
        builder.ToTable(
            "Appointments",
            table =>
            {
                table.HasCheckConstraint("CK_Appointments_Status", $"\"Status\" IN ({statuses})");
                table.HasCheckConstraint("CK_Appointments_Modality", $"\"Modality\" IN ({modalities})");
                table.HasCheckConstraint("CK_Appointments_ScheduleBuffer", $"\"ScheduleBuffer_BeforeMinutes\" BETWEEN 0 AND {ScheduleBuffer.MaxMinutes} AND \"ScheduleBuffer_AfterMinutes\" BETWEEN 0 AND {ScheduleBuffer.MaxMinutes}");
                table.HasCheckConstraint("CK_Appointments_Period", "\"StartsAt\" < \"EndsAt\"");
                table.HasCheckConstraint("CK_Appointments_Pricing", FormattableString.Invariant($"\"Pricing_Price\" BETWEEN 0 AND {Pricing.MaxPrice} AND \"Pricing_MaxDiscountPercentage\" BETWEEN 0 AND {Pricing.MaxDiscountLimit}"));
            });
        builder.HasKey(a => a.Id);
        builder.HasAlternateKey(a => new { a.TenantId, a.Id });

        builder.Property(a => a.TenantId).IsRequired();
        builder.Property(a => a.ClientId).IsRequired();
        builder.Property(a => a.ServiceId).IsRequired();
        builder.Property(a => a.StartsAt).IsRequired();
        builder.Property(a => a.EndsAt).IsRequired();
        builder.Property(a => a.Status).IsRequired().HasConversion<string>().HasMaxLength(16);
        builder.Property(a => a.Modality).IsRequired().HasConversion<string>().HasMaxLength(16);

        builder.HasOne<Client>()
            .WithMany()
            .HasForeignKey(a => new { a.TenantId, a.ClientId })
            .HasPrincipalKey(c => new { c.TenantId, c.Id })
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Service>()
            .WithMany()
            .HasForeignKey(a => new { a.TenantId, a.ServiceId })
            .HasPrincipalKey(s => new { s.TenantId, s.Id })
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(a => new { a.TenantId, a.Code })
            .IsUnique()
            .HasFilter("\"DeletedAt\" IS NULL");

        builder.HasIndex(a => new { a.TenantId, a.ClientId, a.StartsAt });
        builder.HasIndex(a => new { a.TenantId, a.ServiceId });
    }
}
