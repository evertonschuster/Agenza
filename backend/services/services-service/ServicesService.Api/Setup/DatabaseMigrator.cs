using Microsoft.EntityFrameworkCore;
using ServicesService.Infrastructure.Persistence;

namespace ServicesService.Api.Setup;

public static class DatabaseMigrator
{
    public static async Task RunAsync(IServiceProvider services, CancellationToken cancellationToken = default)
    {
        using var scope = services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ServicesDataContext>();

        await dbContext.Database.MigrateAsync(cancellationToken);
    }
}
