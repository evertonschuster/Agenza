using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ServicesService.Infrastructure.Persistence.Configurations;

public class ClientConfiguration : IEntityTypeConfiguration<Client>
{
    public void Configure(EntityTypeBuilder<Client> builder)
    {
        var statuses = string.Join(", ", Enum.GetNames<Status>().Select(status => $"'{status}'"));
        builder.ToTable(
            "Clients",
            table => table.HasCheckConstraint("CK_Clients_Status", $"\"Status\" IN ({statuses})"));
        builder.HasKey(c => c.Id);
        builder.HasAlternateKey(c => new { c.TenantId, c.Id });

        builder.Property(c => c.TenantId).IsRequired();
        builder.Property(c => c.FullName).IsRequired();
        builder.Property(c => c.Status).IsRequired().HasConversion<string>().HasMaxLength(16);

        // Queries cannot reach members through a value-object converter, so listing predicates use generated columns.
        builder.Property<string>("NameNormalized").HasComputedColumnSql("lower(\"FullName\")", stored: true);
        builder.Property<string>("EmailNormalized").HasComputedColumnSql("lower(\"Email\")", stored: true);
        builder.Property<string>("CpfNormalized").HasComputedColumnSql("\"Cpf\"", stored: true);
        builder.Property<string>("PhoneNormalized").HasComputedColumnSql("regexp_replace(\"Phone\", '[^0-9]', '', 'g')", stored: true);
        builder.Property<int?>("BirthdayMonth").HasComputedColumnSql("EXTRACT(MONTH FROM \"BirthDate\")::integer", stored: true);

        // CPF collides among live clients whatever their status, e-mail only among live active ones. The database
        // decides concurrent writes.
        builder.HasIndex(c => new { c.TenantId, c.Cpf })
            .IsUnique()
            .HasFilter("\"Cpf\" IS NOT NULL AND \"DeletedAt\" IS NULL");
        builder.HasIndex(c => new { c.TenantId, c.Email })
            .IsUnique()
            .HasFilter("\"Email\" IS NOT NULL AND \"Status\" = 'Active' AND \"DeletedAt\" IS NULL");

        builder.HasMany(c => c.Guardians)
            .WithOne()
            .HasForeignKey(g => new { g.TenantId, g.ClientId })
            .HasPrincipalKey(c => new { c.TenantId, c.Id })
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(c => c.ReferenceContacts)
            .WithOne()
            .HasForeignKey(r => new { r.TenantId, r.ClientId })
            .HasPrincipalKey(c => new { c.TenantId, c.Id })
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(c => c.Tags)
            .WithOne()
            .HasForeignKey(t => new { t.TenantId, t.ClientId })
            .HasPrincipalKey(c => new { c.TenantId, c.Id })
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(c => c.Guardians).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.Navigation(c => c.ReferenceContacts).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.Navigation(c => c.Tags).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}
