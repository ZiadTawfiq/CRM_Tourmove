using CustomerRelationshipManagement.Data;
using Microsoft.EntityFrameworkCore;

namespace CustomerRelationshipManagement.Repositories
{
    public class LeadDuplicateRepository(AppDbContext dbContext):ILeadDuplicateRepository
    {
        public async Task<bool> CheckExistenceLeadDuplicate(string salesRepId, string PhoneNumber)
        {
            var exists = await dbContext.LeadDuplicates
                .AnyAsync(ld =>
                    ld.AttemptedByEmployeeId == salesRepId &&
                    ld.Lead.PhoneNumber == PhoneNumber &&
                    ld.Status == DuplicateStatus.Pending);
            return exists;
        }

        public async Task<LeadDuplicate?> GetPendingDuplicateAsync(string salesRepId, string phoneNumber)
        {
            return await dbContext.LeadDuplicates
                .FirstOrDefaultAsync(ld =>
                    ld.AttemptedByEmployeeId == salesRepId &&
                    ld.Lead.PhoneNumber == phoneNumber &&
                    ld.Status == DuplicateStatus.Pending);
        }

        public async Task CreateAsync(LeadDuplicate leadDuplicate)
        {
            dbContext.LeadDuplicates.Add(leadDuplicate);
            await dbContext.SaveChangesAsync();
        }

        public async Task<LeadDuplicate?> GetByIdAsync(int id)
        {
            return await dbContext.LeadDuplicates
                .Include(d => d.Lead)
                .FirstOrDefaultAsync(d => d.Id == id);
        }

        public async Task<List<LeadDuplicate>> GetDuplicatesByProjectIdsAsync(List<int> projectIds,DateTime? startDate,DateTime? endDate)
        {
            startDate = startDate ?? DateTime.Today.AddDays(-1);
            endDate = endDate ?? DateTime.Today.AddDays(1);

            return await dbContext.LeadDuplicates
            .Include(d => d.Lead)
                .ThenInclude(l => l.Employee)

            .Include(d => d.Lead)
                .ThenInclude(l => l.Channel)

            .Include(d => d.Lead)
                .ThenInclude(l => l.ProjectLeads)
                    .ThenInclude(pl => pl.Project)

            .Include(d => d.DuplicateLead)
                .ThenInclude(l => l.Employee)

            .Include(d => d.DuplicateLead)
                .ThenInclude(l => l.Channel)

            .Include(d => d.DuplicateLead)
                .ThenInclude(l => l.ProjectLeads)
                    .ThenInclude(pl => pl.Project)

            .Where(d =>
                d.Status == DuplicateStatus.Created &&
                d.CreatedAt >= startDate &&
                d.CreatedAt <= endDate &&
                projectIds.Contains(
                    d.Lead.ProjectLeads.FirstOrDefault()!.ProjectId))
            .AsSplitQuery()
            .AsNoTracking()
            .ToListAsync();

          
        }

        public async Task<List<LeadDuplicate>> GetPendingDuplicatesAsync()
        {
            return await dbContext.LeadDuplicates
                .Include(d => d.AttemptedByEmployee)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.Employee)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.Channel)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.LeadGroups)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.ProjectLeads)
                        .ThenInclude(pl => pl.Project)
                .Where(d => d.Status == DuplicateStatus.Pending)
                .OrderByDescending(d => d.CreatedAt)
                .AsSplitQuery()
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<List<LeadDuplicate>> GetAllDuplicatesWithDetailsAsync()
        {
            return await dbContext.LeadDuplicates
                .Include(d => d.AttemptedByEmployee)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.Employee)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.Channel)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.LeadGroups)
                .Include(d => d.Lead)
                    .ThenInclude(l => l.ProjectLeads)
                        .ThenInclude(pl => pl.Project)
                .OrderByDescending(d => d.CreatedAt)
                .AsSplitQuery()
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var existing = await dbContext.LeadDuplicates.FindAsync(id);
            if (existing == null)
            {
                throw new KeyNotFoundException($"Duplicate request with id {id} not found.");
            }
            dbContext.LeadDuplicates.Remove(existing);
            await dbContext.SaveChangesAsync();
        }

        public async Task SaveChangesAsync()
        {
            await dbContext.SaveChangesAsync();
        }
    }
}
