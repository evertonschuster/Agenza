using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Npgsql;
using ServicesService.Application.Abstractions;

namespace ServicesService.Infrastructure.Persistence;

public class UnitOfWork : IUnitOfWork
{
    private const string UniqueViolationSqlState = "23505";

    private readonly ServicesDataContext _dbContext;
    private readonly ILogger<UnitOfWork> _logger;

    public UnitOfWork(ServicesDataContext dbContext, ILogger<UnitOfWork> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<PersistenceResult<int>> SaveChangesAsync(CancellationToken cancellationToken)
    {
        var ambientTransaction = _dbContext.Database.CurrentTransaction;

        try
        {
            var affectedRows = await _dbContext.SaveChangesAsync(cancellationToken);

            if (ambientTransaction is not null)
            {
                await ambientTransaction.CommitAsync(cancellationToken);
            }

            return PersistenceResult.Success(affectedRows);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            if (ambientTransaction is not null)
            {
                await ambientTransaction.RollbackAsync(cancellationToken);
            }

            _logger.LogWarning(exception, "Saving changes failed with {Kind}", PersistenceErrorKind.ConcurrencyConflict);

            return PersistenceResult.Failure<int>(new PersistenceError(PersistenceErrorKind.ConcurrencyConflict, null));
        }
        catch (DbUpdateException exception) when (IsUniqueViolation(exception, out var constraintName))
        {
            if (ambientTransaction is not null)
            {
                await ambientTransaction.RollbackAsync(cancellationToken);
            }

            _logger.LogWarning(
                "Saving changes failed with {Kind} on {ConstraintName}",
                PersistenceErrorKind.UniqueConstraintViolation,
                constraintName);

            return PersistenceResult.Failure<int>(
                new PersistenceError(PersistenceErrorKind.UniqueConstraintViolation, constraintName));
        }
    }

    public async Task RollbackAsync(CancellationToken cancellationToken)
    {
        var ambientTransaction = _dbContext.Database.CurrentTransaction;
        if (ambientTransaction is not null)
        {
            await ambientTransaction.RollbackAsync(cancellationToken);
        }
    }

    // Pre-checks can race; the database remains the authority on uniqueness.
    private static bool IsUniqueViolation(DbUpdateException exception, out string? constraintName)
    {
        if (exception.InnerException is PostgresException { SqlState: UniqueViolationSqlState } postgresException)
        {
            constraintName = postgresException.ConstraintName;
            return true;
        }

        constraintName = null;
        return false;
    }
}
