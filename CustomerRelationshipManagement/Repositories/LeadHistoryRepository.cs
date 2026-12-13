using CustomerRelationshipManagement.Data;
using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using Microsoft.EntityFrameworkCore;

namespace CustomerRelationshipManagement.Repositories
{
    public class LeadHistoryRepository(AppDbContext appDbContext) : IleadHistoryRepository
    {
        public async Task CreateChangeHistories(List<LeadHistory> histories)
        {
            await appDbContext.LeadHistories.AddRangeAsync(histories);
        }

        public async Task CreateChangeHistory(LeadHistory leadHistory)
        {
            await appDbContext.LeadHistories.AddAsync(leadHistory);
        }

        public async Task<List<LeadHistory>> GetLeadHistoryAsync(int id)
        {
            return await appDbContext.LeadHistories
                .Include(h => h.ChangedByEmployee)
                .Where(_ => _.LeadId == id)
                .OrderByDescending(_ => _.ChangedAt)
                .ToListAsync();
        }
    }
}
