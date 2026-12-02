namespace ServicesService.Application.Abstractions;

public interface ICodeGenerator
{
    Task<int> GetNextCodeAsync<TEntity>(CancellationToken cancellationToken)
        where TEntity : TenantOwnedEntity;
}
