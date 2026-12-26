using CustomerRelationshipManagement.Data;
using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using Microsoft.EntityFrameworkCore;

namespace CustomerRelationshipManagement.Repositories
{
    public class LeadRepository(AppDbContext dbContext ) : ILeadRepository
    {
        public async Task CreateAsync(Lead lead)
        {
  
            dbContext.Leads.Add(lead);
            await dbContext.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var existingLead = await dbContext.Leads.FindAsync(id);
            if (existingLead == null)
            {
                throw new KeyNotFoundException($"Lead with id {id} not found!");
            }

            var duplicates = await dbContext.LeadDuplicates
                .Where(d => d.LeadId == id || d.DuplicateLeadId == id)
                .ToListAsync();
            if (duplicates.Count > 0)
            {
                dbContext.LeadDuplicates.RemoveRange(duplicates);
            }

            var histories = await dbContext.LeadHistories
                .Where(h => h.LeadId == id)
                .ToListAsync();
            if (histories.Count > 0)
            {
                dbContext.LeadHistories.RemoveRange(histories);
            }

            dbContext.Leads.Remove(existingLead);
            await dbContext.SaveChangesAsync();
        }

        private IQueryable<Lead> BuildLeadsWithDetailsQuery()
        {
            return dbContext.Leads
                .Include(l => l.Employee)
                .Include(l => l.Channel)
                .Include(l => l.LeadGroups)
                .Include(l => l.ProjectLeads)
                    .ThenInclude(pl => pl.Project)
                .AsSplitQuery();
        }

        public async Task<IEnumerable<Lead>> GetAllAsync()
        {
            return await BuildLeadsWithDetailsQuery()
                .OrderByDescending(l => l.Created)
                .ToListAsync();
        }

        public async Task<Lead?> GetByIdAsync(int id)
        {
            return await BuildLeadsWithDetailsQuery()
                .FirstOrDefaultAsync(l => l.Id == id);
        }

        public async Task<List<Lead>> GetLeadsByIdsAsync(List<int> leadIds)
        {
           var leads = await dbContext.Leads.Where(l => leadIds.Contains(l.Id)).ToListAsync();
           return leads;
        }

        public async Task<Lead?> GetLeadByPhoneNumberAndGroupId(
            string phoneNumber, int groupId)
         {

               return await dbContext.Leads
               .Include(l => l.LeadGroups)
               .FirstOrDefaultAsync(l =>
               l.PhoneNumber == phoneNumber &&
               l.LeadGroups.Any(lg => lg.GroupId == groupId));
         }

        public async Task SaveChangesAsync()
        {
            await dbContext.SaveChangesAsync();
        }

        public async Task<List<Lead>> SearchByPhoneNumber(string phoneNumber)
        {
            var leads = await dbContext.Leads
                .Where(l => l.PhoneNumber.Contains(phoneNumber))
                .ToListAsync();
            return leads;
        }

   

        public Task<List<Comment>> GetCommentsForLead(int leadId)
        {
            return dbContext.Comments
                .Where(c => c.LeadId == leadId)
                .ToListAsync();
        }

      

        public IQueryable<Lead> GetLeadsQuery()
        {
            return BuildLeadsWithDetailsQuery();
        }

        public async Task<List<Lead>> GetCampaignLeadsAsync()
        {

            var campaignLeads = await dbContext.Leads
                .Where(l => l.Channel.IsCampaign)
                .ToListAsync();
            return campaignLeads;
        }

        public async Task<List<Lead>> GetNoCampaignLeadsAsync()
        {

            var noCampaignLeads = await dbContext.Leads
                .Where(l => !l.Channel.IsCampaign)
                .ToListAsync();
            return noCampaignLeads;
        }

        public async Task<List<Lead>> GetLeadsForSalesRep(string userId)
        {
            return await BuildLeadsWithDetailsQuery()
                .Where(l => l.EmployeeId == userId)
                .ToListAsync();
        }

        public async Task<List<Lead>> GetLeadsForTeamLeader(List<int> groupIds)
        {
            return await BuildLeadsWithDetailsQuery()
                .Where(l => l.LeadGroups.Any(lg => groupIds.Contains(lg.GroupId ?? 0)))
                .ToListAsync();
        }

        public async Task<(List<Lead> Items, int TotalItems)> GetPagedAsync(
            int pageNumber,
            int pageSize,
            string? salesRepUserId = null,
            List<int>? teamLeaderGroupIds = null,
            bool campaignOnly = false)
        {
            IQueryable<Lead> query = BuildLeadsWithDetailsQuery().AsNoTracking();

            if (!string.IsNullOrEmpty(salesRepUserId))
            {
                query = query.Where(l => l.EmployeeId == salesRepUserId);
            }
            else if (teamLeaderGroupIds != null)
            {
                query = query.Where(l => l.LeadGroups.Any(lg => lg.GroupId.HasValue && teamLeaderGroupIds.Contains(lg.GroupId.Value)));
            }
            else if (campaignOnly)
            {
                query = query.Where(l => l.Channel.IsCampaign);
            }

            var totalItems = await query.CountAsync();

            var items = await query
                .OrderByDescending(l => l.Created)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (items, totalItems);
        }
    }
}
