using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ServicesService.Infrastructure.Persistence.Configurations;

public class ServiceConfiguration : IEntityTypeConfiguration<Service>
{
    public void Configure(EntityTypeBuilder<Service> builder)
    {
        var statuses = string.Join(", ", Enum.GetNames<ServiceStatus>().Select(status => $"'{status}'"));
        builder.ToTable(
            "Services",
            table =>
            {
                table.HasCheckConstraint("CK_Services_Status", $"\"Status\" IN ({statuses})");
                table.HasCheckConstraint(
                    "CK_Services_ReturnSuggestionDays",
                    $"\"ReturnSuggestionDays\" IS NULL OR \"ReturnSuggestionDays\" BETWEEN {Service.ReturnSuggestionMinDays} AND {Service.ReturnSuggestionMaxDays}");
                table.HasCheckConstraint(
                    "CK_Services_ScheduleBuffer",
                    $"\"ScheduleBuffer_BeforeMinutes\" BETWEEN 0 AND {ScheduleBuffer.MaxMinutes} AND \"ScheduleBuffer_AfterMinutes\" BETWEEN 0 AND {ScheduleBuffer.MaxMinutes} AND \"Duration_MaxMinutes\" + \"ScheduleBuffer_BeforeMinutes\" + \"ScheduleBuffer_AfterMinutes\" <= {ServiceDuration.MaxAllowedMinutes}");
                table.HasCheckConstraint(
                    "CK_Services_Pricing",
                    FormattableString.Invariant($"\"Pricing_Price\" BETWEEN 0 AND {Pricing.MaxPrice} AND \"Pricing_MaxDiscountPercentage\" BETWEEN 0 AND {Pricing.MaxDiscountLimit}"));
                table.HasCheckConstraint("CK_Services_Modality", "\"Modality_AttendsInPerson\" OR \"Modality_AttendsOnline\"");
            });
        builder.HasKey(s => s.Id);
        builder.HasAlternateKey(s => new { s.TenantId, s.Id });

        builder.Property(s => s.TenantId).IsRequired();
        builder.Property(s => s.Code).IsRequired();
        builder.Property(s => s.Name).IsRequired().HasMaxLength(Service.NameMaxLength);
        builder.Property(s => s.Description).HasMaxLength(Service.DescriptionMaxLength);
        builder.Property(s => s.ReturnSuggestionDays);
        builder.Property(s => s.Status).IsRequired().HasConversion<string>().HasMaxLength(16);
        builder.Property(s => s.CategoryId);
        builder.Property(s => s.Version).IsRowVersion();
        builder.HasOne<Category>()
            .WithMany()
            .HasForeignKey(s => new { s.TenantId, s.CategoryId })
            .HasPrincipalKey(c => new { c.TenantId, c.Id })
            .OnDelete(DeleteBehavior.Restrict);

        // The database enforces case-insensitive uniqueness, so two concurrent requests cannot both persist "Corte" and "corte".
        builder.Property<string>("NameNormalized").HasComputedColumnSql("lower(\"Name\")", stored: true);
        builder.HasIndex("TenantId", "NameNormalized")
            .IsUnique()
            .HasFilter("\"DeletedAt\" IS NULL");

        builder.HasIndex(s => new { s.TenantId, s.Code })
            .IsUnique()
            .HasFilter("\"DeletedAt\" IS NULL");

        builder.PrimitiveCollection(s => s.TagIds);
    }
}
