using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;

namespace CustomerRelationshipManagement.Repositories
{
    public interface ILeadRepository
    {
        Task CreateAsync(Lead lead);
        Task DeleteAsync(int id);
        Task<Lead?> GetByIdAsync(int id);
        Task<IEnumerable<Lead>> GetAllAsync();
        Task<List<Lead>> SearchByPhoneNumber(string phoneNumber);
        Task<List<Lead>> GetLeadsByIdsAsync(List<int> leadIds);
        Task SaveChangesAsync();
        Task<Lead?> GetLeadByPhoneNumberAndGroupId(string phoneNumber, int groupId);
        Task<List<Comment>> GetCommentsForLead(int leadId);
        IQueryable<Lead> GetLeadsQuery();
        Task<List<Lead>> GetCampaignLeadsAsync();
        Task<List<Lead>> GetLeadsForSalesRep(string userId);
        Task<List<Lead>> GetLeadsForTeamLeader(List<int> groupIds);
        Task<(List<Lead> Items, int TotalItems)> GetPagedAsync(
            int pageNumber,
            int pageSize,
            string? salesRepUserId = null,
            List<int>? teamLeaderGroupIds = null,
            bool campaignOnly = false);

    }
}
