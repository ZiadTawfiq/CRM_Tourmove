using CustomerRelationshipManagement.Data;
using Microsoft.EntityFrameworkCore.Storage;

namespace CustomerRelationshipManagement.Design
{
    public class UnitOfWork(AppDbContext appDbContext) : IUnitOfWork
    {
        private IDbContextTransaction? _transaction;

        public async Task BeginTransactionAsync()
        {
            _transaction = await appDbContext.Database.BeginTransactionAsync(); 
        }

        public async Task CommitAsync()
        {
            await _transaction!.CommitAsync();
            await _transaction.DisposeAsync();
        }

        public async Task RollbackAsync()
        {
            if (_transaction != null)
            {
                await _transaction.RollbackAsync();
                await _transaction.DisposeAsync();
            }
        }

        public async Task SaveChangesAsync()
        {
            await appDbContext.SaveChangesAsync();
        }
    }
}
