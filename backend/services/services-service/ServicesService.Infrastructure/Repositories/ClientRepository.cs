using Admin.SharedKernel;
using Admin.SharedKernel.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ServicesService.Application.Abstractions;
using ServicesService.Application.Clients;
using ServicesService.Application.Tags;
using ServicesService.Infrastructure.Persistence;

namespace ServicesService.Infrastructure.Repositories;

public class ClientRepository : RepositoryBase<Client>, IClientRepository
{
    public ClientRepository(ServicesDataContext dbContext)
        : base(dbContext)
    {
    }

    public Task<Client?> GetByIdAsync(Guid clientId, CancellationToken cancellationToken)
    {
        return WithContacts(Set).FirstOrDefaultAsync(client => client.Id == clientId, cancellationToken);
    }

    public async Task<IReadOnlyList<Client>> GetByIdsAsync(IReadOnlyCollection<Guid> clientIds, CancellationToken cancellationToken)
    {
        return await WithContacts(Set)
            .Where(client => clientIds.Contains(client.Id))
            .ToListAsync(cancellationToken);
    }

    public Task<PagedResult<Client>> ListAsync(ClientListFilter filter, CancellationToken cancellationToken)
    {
        return ListPagedAsync(filter, query => FilterAndOrder(WithContacts(query), filter), cancellationToken);
    }

    private static IQueryable<Client> WithContacts(IQueryable<Client> query)
    {
        return query
            .Include(client => client.Guardians.OrderBy(guardian => guardian.Name).ThenBy(guardian => guardian.Id))
            .Include(client => client.ReferenceContacts.OrderBy(contact => contact.Name).ThenBy(contact => contact.Id))
            .Include(client => client.Tags)
            .AsSplitQuery();
    }

    private static IOrderedQueryable<Client> FilterAndOrder(IQueryable<Client> query, ClientListFilter filter)
    {
        if (filter.Status is { } wantedStatus)
        {
            query = query.Where(client => client.Status == wantedStatus);
        }

        if (filter.Text is { } text)
        {
            query = Search(query, text, filter.CpfDigits, filter.PhoneDigits);
        }

        if (filter.TagId is { } tagId)
        {
            query = query.Where(client => client.Tags.Any(tag => tag.TagId == tagId));
        }

        if (filter.BirthdayMonth is { } birthdayMonth)
        {
            query = query.Where(client => EF.Property<int?>(client, "BirthdayMonth") == birthdayMonth);
        }

        return query
            .OrderBy(client => EF.Property<string>(client, "NameNormalized"))
            .ThenBy(client => client.Id);
    }

    private static IQueryable<Client> Search(IQueryable<Client> query, string text, string? cpfDigits, string? phoneDigits)
    {
        return query.Where(client =>
            EF.Property<string>(client, "NameNormalized").Contains(text)
            || EF.Property<string>(client, "EmailNormalized").Contains(text)
            || (cpfDigits != null && EF.Property<string>(client, "CpfNormalized").Contains(cpfDigits))
            || (phoneDigits != null && EF.Property<string>(client, "PhoneNormalized").Contains(phoneDigits)));
    }

    public async Task UpdateAsync(Client client, CancellationToken cancellationToken)
    {
        await SyncContactsAsync(client.Id, client.Guardians, cancellationToken);
        await SyncContactsAsync(client.Id, client.ReferenceContacts, cancellationToken);
        await SyncTagsAsync(client.Id, client.Tags, cancellationToken);

        DbContext.Entry(client).State = EntityState.Modified;
    }

    private async Task SyncContactsAsync<TContact>(Guid clientId, IReadOnlyCollection<TContact> currentContacts, CancellationToken cancellationToken) where TContact : ClientContact
    {
        var existingContacts = await DbContext.Set<TContact>()
            .Where(contact => contact.ClientId == clientId)
            .ToListAsync(cancellationToken);

        var currentIds = currentContacts.Select(contact => contact.Id).ToHashSet();
        var existingIds = existingContacts.Select(contact => contact.Id).ToHashSet();

        var removedContacts = existingContacts.ExceptBy(currentIds, contact => contact.Id);
        var addedContacts = currentContacts.ExceptBy(existingIds, contact => contact.Id);

        DbContext.RemoveRange(removedContacts);
        DbContext.Set<TContact>().AddRange(addedContacts);
    }

    private async Task SyncTagsAsync(Guid clientId, IReadOnlyCollection<ClientTag> currentTags, CancellationToken cancellationToken)
    {
        var existingTags = await DbContext.Set<ClientTag>()
            .Where(tag => tag.ClientId == clientId)
            .ToListAsync(cancellationToken);

        var currentIds = currentTags.Select(tag => tag.Id).ToHashSet();
        var existingIds = existingTags.Select(tag => tag.Id).ToHashSet();

        var removedTags = existingTags.ExceptBy(currentIds, tag => tag.Id);
        var addedTags = currentTags.ExceptBy(existingIds, tag => tag.Id);

        DbContext.RemoveRange(removedTags);
        DbContext.Set<ClientTag>().AddRange(addedTags);
    }

    public Task<int> CountByTagIdAsync(Guid tagId, CancellationToken cancellationToken)
    {
        return Set
            .Where(client => client.Tags.Any(tag => tag.TagId == tagId))
            .CountAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TagUsage>> ListByTagIdAsync(Guid tagId, int limit, CancellationToken cancellationToken)
    {
        var clients = await Set
            .Where(client => client.Tags.Any(tag => tag.TagId == tagId))
            .OrderBy(client => EF.Property<string>(client, "NameNormalized"))
            .ThenBy(client => client.Id)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return clients
            .Select(client => new TagUsage(client.Id, client.FullName.Value))
            .ToList();
    }

    public Task<Client?> FindByCpfAsync(CpfNumber cpf, Guid? excludeClientId, CancellationToken cancellationToken)
    {
        return Set
            .FirstOrDefaultAsync(c => c.Cpf == cpf && (excludeClientId == null || c.Id != excludeClientId), cancellationToken);
    }

    public Task<Client?> FindActiveByEmailAsync(
        EmailAddress email,
        Guid? excludeClientId,
        CancellationToken cancellationToken)
    {
        return Set
            .FirstOrDefaultAsync(
                c => c.Email == email
                    && c.Status == Status.Active
                    && (excludeClientId == null || c.Id != excludeClientId),
                cancellationToken);
    }
}
