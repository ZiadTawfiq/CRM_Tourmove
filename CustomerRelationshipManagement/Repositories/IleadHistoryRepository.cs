using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;

namespace CustomerRelationshipManagement.Repositories
{
    public interface IleadHistoryRepository
    {
        Task CreateChangeHistory(LeadHistory leadHistory);
        Task CreateChangeHistories(List<LeadHistory> histories);
        Task<List<LeadHistory>> GetLeadHistoryAsync(int id); 
    }
}
