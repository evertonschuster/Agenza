using Admin.SharedKernel;
using ServicesService.Application.Clients;
using ServicesService.Application.Tags;

namespace ServicesService.Application.Abstractions;

public interface IClientRepository
{
    Task<Client?> GetByIdAsync(Guid clientId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Client>> GetByIdsAsync(IReadOnlyCollection<Guid> clientIds, CancellationToken cancellationToken);

    Task<PagedResult<Client>> ListAsync(ClientListFilter filter, CancellationToken cancellationToken);

    Task UpdateAsync(Client client, CancellationToken cancellationToken);

    Task<int> CountByTagIdAsync(Guid tagId, CancellationToken cancellationToken);

    Task<IReadOnlyList<TagUsage>> ListByTagIdAsync(Guid tagId, int limit, CancellationToken cancellationToken);

    // excludeClientId ignores the client being edited, so saving a client without changing its CPF isn't a self-conflict.
    Task<Client?> FindByCpfAsync(CpfNumber cpf, Guid? excludeClientId, CancellationToken cancellationToken);

    Task<Client?> FindActiveByEmailAsync(EmailAddress email, Guid? excludeClientId, CancellationToken cancellationToken);

    void Add(Client client);

    void Remove(Client client);
}
