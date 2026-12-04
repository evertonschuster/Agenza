using Admin.SharedKernel.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;

namespace ServicesService.Infrastructure.Persistence;

public class ServicesDataContext : DbContext
{
    private readonly Guid? _currentTenantId;

    public ServicesDataContext(DbContextOptions<ServicesDataContext> options, ICurrentTenantProvider? currentTenantProvider = null)
        : base(options)
    {
        _currentTenantId = currentTenantProvider is not null && currentTenantProvider.TryGetTenantId(out var tenantId)
            ? tenantId
            : null;
    }

    public Guid CurrentTenantId => _currentTenantId ?? Guid.Empty;

    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<TenantSequence> TenantSequences => Set<TenantSequence>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.AddValueObjectConversions(typeof(ServiceValueObjects), typeof(ServicesDataContext));
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.HasDefaultSchema("services");

        builder.ApplyConfigurationsFromAssembly(typeof(ServicesDataContext).Assembly);
        builder.ApplyAuditableConventions(this, typeof(BaseEntity), typeof(ITenantOwned));
    }
}
