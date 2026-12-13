namespace CustomerRelationshipManagement.Repositories
{

    public interface ILeadDuplicateRepository
    {
        Task CreateAsync(LeadDuplicate leadDuplicate);
        Task<LeadDuplicate?> GetByIdAsync(int id);
        Task<List<LeadDuplicate>> GetDuplicatesByProjectIdsAsync(List<int> projectIds, DateTime? startDate, DateTime? endDate);
        Task<List<LeadDuplicate>> GetPendingDuplicatesAsync();
        Task<List<LeadDuplicate>> GetAllDuplicatesWithDetailsAsync();
        Task<bool> CheckExistenceLeadDuplicate(string salesRepId , string PhoneNumber);
        Task<LeadDuplicate?> GetPendingDuplicateAsync(string salesRepId, string phoneNumber);
        Task DeleteAsync(int id);
        Task SaveChangesAsync();
    }
}
