using Admin.SharedKernel;
using Admin.SharedKernel.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Services;
using ServicesService.Application.Tags;
using ServicesService.Infrastructure.Persistence;

namespace ServicesService.Infrastructure.Repositories;

public class ServiceRepository : RepositoryBase<Service>, IServiceRepository
{
    public ServiceRepository(ServicesDataContext dbContext)
        : base(dbContext)
    {
    }

    public async Task<IReadOnlyList<Service>> GetByIdsAsync(IReadOnlyCollection<Guid> serviceIds, CancellationToken cancellationToken)
    {
        return await Set
            .Where(service => serviceIds.Contains(service.Id))
            .ToListAsync(cancellationToken);
    }

    public Task<PagedResult<Service>> ListAsync(ServiceListFilter filter, CancellationToken cancellationToken)
    {
        return ListPagedAsync(filter, query => FilterAndOrder(query, filter), cancellationToken);
    }

    private static IOrderedQueryable<Service> FilterAndOrder(IQueryable<Service> query, ServiceListFilter filter)
    {
        if (filter.Status is { } status)
        {
            query = query.Where(service => service.Status == status);
        }

        if (filter.Code is { } code)
        {
            query = query.Where(service => service.Code == code);
        }
        else if (filter.Text is { } text)
        {
            query = query.Where(service => EF.Property<string>(service, "NameNormalized").Contains(text));
        }

        if (filter.CategoryId is { } categoryId)
        {
            query = query.Where(service => service.CategoryId == categoryId);
        }

        if (filter.TagId is { } tagId)
        {
            query = query.Where(service => service.TagIds.Contains(tagId));
        }

        return query
            .OrderBy(service => service.Name)
            .ThenBy(service => service.Id);
    }

    public Task<Service?> GetByIdAsync(Guid serviceId, CancellationToken cancellationToken) =>
        Set.FirstOrDefaultAsync(s => s.Id == serviceId, cancellationToken);

    public Task UpdateAsync(Service service, CancellationToken cancellationToken)
    {
        DbContext.Entry(service).State = EntityState.Modified;
        return Task.CompletedTask;
    }

    public Task<bool> NameExistsAsync(string name, Guid? excludeServiceId, CancellationToken cancellationToken)
    {
        var normalized = name.Trim().ToLowerInvariant();
        return AnyAsync(
            s => EF.Property<string>(s, "NameNormalized") == normalized
                && (excludeServiceId == null || s.Id != excludeServiceId),
            cancellationToken);
    }

    public Task<int> CountByCategoryIdAsync(Guid categoryId, CancellationToken cancellationToken) =>
        Set.CountAsync(s => s.CategoryId == categoryId, cancellationToken);

    public Task<int> CountByTagIdAsync(Guid tagId, CancellationToken cancellationToken) =>
        Set.CountAsync(s => s.TagIds.Contains(tagId), cancellationToken);

    public async Task<IReadOnlyList<TagUsage>> ListByTagIdAsync(Guid tagId, int limit, CancellationToken cancellationToken)
    {
        return await Set
            .Where(service => service.TagIds.Contains(tagId))
            .OrderBy(service => service.Name)
            .ThenBy(service => service.Id)
            .Take(limit)
            .Select(service => new TagUsage(service.Id, service.Name))
            .ToListAsync(cancellationToken);
    }
}
