using Admin.SharedKernel;
using Admin.SharedKernel.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Categories;
using ServicesService.Infrastructure.Persistence;

namespace ServicesService.Infrastructure.Repositories;

public class CategoryRepository : RepositoryBase<Category>, ICategoryRepository
{
    public CategoryRepository(ServicesDataContext dbContext)
        : base(dbContext)
    {
    }

    public Task<PagedResult<Category>> ListAsync(CategoryListFilter filter, CancellationToken cancellationToken) =>
        ListPagedAsync(filter, query => FilterAndOrder(query, filter), cancellationToken);

    private static IOrderedQueryable<Category> FilterAndOrder(IQueryable<Category> query, CategoryListFilter filter)
    {
        if (filter.Text is { } text)
        {
            query = query.Where(category => EF.Property<string>(category, "NameNormalized").Contains(text));
        }

        if (filter.Ids is { Count: > 0 } ids)
        {
            query = query.Where(category => ids.Contains(category.Id));
        }

        return query
            .OrderBy(category => category.Name)
            .ThenBy(category => category.Id);
    }

    public Task<Category?> GetByIdAsync(Guid categoryId, CancellationToken cancellationToken) =>
        FindAsync(c => c.Id == categoryId, cancellationToken);

    public Task UpdateAsync(Category category, CancellationToken cancellationToken)
    {
        DbContext.Entry(category).State = EntityState.Modified;
        return Task.CompletedTask;
    }

    public async Task<IReadOnlyList<Category>> GetByIdsAsync(IReadOnlyCollection<Guid> categoryIds, CancellationToken cancellationToken)
    {
        if (categoryIds.Count == 0)
        {
            return [];
        }

        return await ListAsync(c => categoryIds.Contains(c.Id), order: null, cancellationToken);
    }

    public Task<bool> NameExistsAsync(string name, Guid? excludeCategoryId, CancellationToken cancellationToken)
    {
        var normalized = name.Trim().ToLowerInvariant();
        return AnyAsync(
            c => EF.Property<string>(c, "NameNormalized") == normalized
                && (excludeCategoryId == null || c.Id != excludeCategoryId),
            cancellationToken);
    }
}
