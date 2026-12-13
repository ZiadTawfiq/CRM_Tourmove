namespace CustomerRelationshipManagement.Design
{
    public interface IUnitOfWork
    {
          Task BeginTransactionAsync();
          Task CommitAsync();
          Task RollbackAsync();
          Task SaveChangesAsync();
       
    }
}
