using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.LeadDuplicationHandler;
using CustomerRelationshipManagement.Repositories;

namespace CustomerRelationshipManagement.Sevices
{
    public class LeadDuplicateService(
        IEmployeeService employeeService,
        ILeadRepository leadRepository,
        ILeadDuplicateRepository leadDuplicateRepository,
        IGroupRepository groupRepository,
        IProjectRepository projectRepository,
        IChannelRepository channelRepository,
        IEnumerable<ILeadDuplicationHandler> duplicationHandlers) : IleadDuplicateService
    {
        private readonly IEnumerable<ILeadDuplicationHandler> _duplicationHandlers = duplicationHandlers;

        public async Task<int> DuplicateLead(int leadId, CreateLeadDto? attemptedLead = null)
        {
            var user = await employeeService.GetCurrentUserAsync();

            var duplicateLead = new LeadDuplicate
            {
                LeadId = leadId,
                Status = DuplicateStatus.Pending,
                AttemptedByEmployeeId = user?.Id ?? "emp-101",
                CreatedAt = DateTime.UtcNow,
                AttemptedName = attemptedLead?.Name,
                AttemptedPhoneNumber = attemptedLead?.PhoneNumber,
                AttemptedProjectId = attemptedLead?.ProjectId > 0 ? attemptedLead.ProjectId : null,
                AttemptedChannelId = attemptedLead?.ChannelId,
                AttemptedBudget = attemptedLead?.Budget,
                AttemptedTypeLead = attemptedLead?.TypeLead,
                AttemptedAssignedEmployeeId = attemptedLead?.EmployeeId,
            };
            var lead= await leadRepository.GetByIdAsync(leadId);
            if (lead == null)
            {
                throw new Exception("Lead not Found"); 
            }
            var phoneNum = lead.PhoneNumber;
            var existingPending = await leadDuplicateRepository.GetPendingDuplicateAsync(user!.Id, phoneNum);
            if (existingPending != null)
            {
                if (attemptedLead != null)
                {
                    existingPending.AttemptedName = attemptedLead.Name;
                    existingPending.AttemptedPhoneNumber = attemptedLead.PhoneNumber;
                    existingPending.AttemptedProjectId = attemptedLead.ProjectId > 0 ? attemptedLead.ProjectId : null;
                    existingPending.AttemptedChannelId = attemptedLead.ChannelId;
                    existingPending.AttemptedBudget = attemptedLead.Budget;
                    existingPending.AttemptedTypeLead = attemptedLead.TypeLead;
                    existingPending.AttemptedAssignedEmployeeId = attemptedLead.EmployeeId;
                    existingPending.CreatedAt = DateTime.UtcNow;
                    await leadDuplicateRepository.SaveChangesAsync();
                }
                return existingPending.Id;
            }

            await leadDuplicateRepository.CreateAsync(duplicateLead);
            return duplicateLead.Id;
        }

        public async Task<List<PendingDuplicateDto>> GetPendingDuplicatesForCurrentUserAsync()
        {
            var currentUser = await employeeService.GetCurrentUserAsync();
            if (currentUser.Role == CustomerRelationshipManagement.Entities.Role.SalesRep ||
                currentUser.Role == CustomerRelationshipManagement.Entities.Role.Marketer)
            {
                return new List<PendingDuplicateDto>();
            }

            var allDuplicates = await leadDuplicateRepository.GetAllDuplicatesWithDetailsAsync();
            IEnumerable<LeadDuplicate> visibleDuplicates = allDuplicates;

            if (currentUser.Role == CustomerRelationshipManagement.Entities.Role.TeamLeader)
            {
                var groups = await groupRepository.GetAllAsync();
                var leaderGroups = groups
                    .Where(g => g.Id == currentUser.GroupId || g.TeamLeadersIds.Contains(currentUser.Id))
                    .ToList();
                var leaderGroupIds = leaderGroups.Select(g => g.Id).ToHashSet();

                visibleDuplicates = allDuplicates.Where(d =>
                    d.AttemptedByEmployee?.Role != CustomerRelationshipManagement.Entities.Role.Marketer &&
                    d.Lead != null &&
                    d.Lead.LeadGroups.Any(lg => lg.GroupId.HasValue && leaderGroupIds.Contains(lg.GroupId.Value)));
            }

            var visibleList = visibleDuplicates.ToList();
            var pendingGroups = visibleList
                .Where(d => d.Status == DuplicateStatus.Pending)
                .GroupBy(d => d.LeadId)
                .ToList();

            var projectsMap = (await projectRepository.GetAllAsync()).ToDictionary(p => p.Id, p => p.Name);
            var channelsMap = (await channelRepository.GetAllAsync()).ToDictionary(c => c.Id, c => c.Name);
            var employeesMap = (await employeeService.GetAllAsync()).ToDictionary(e => e.Id, e => e.FullName);

            return pendingGroups.Select(grp =>
            {
                var latestPending = grp.OrderByDescending(x => x.CreatedAt).First();
                var lead = latestPending.Lead;
                var allAttemptsForLead = visibleList
                    .Where(x => x.LeadId == grp.Key)
                    .OrderByDescending(x => x.CreatedAt)
                    .Select(x => new DuplicateAttemptDto
                    {
                        Id = x.Id,
                        AttemptedByEmployeeId = x.AttemptedByEmployeeId,
                        AttemptedByName = x.AttemptedByEmployee?.Name,
                        AttemptedByRole = x.AttemptedByEmployee?.Role.ToString(),
                        AttemptedName = x.AttemptedName,
                        AttemptedPhoneNumber = x.AttemptedPhoneNumber,
                        AttemptedProjectName = x.AttemptedProjectId.HasValue && projectsMap.TryGetValue(x.AttemptedProjectId.Value, out var pName) ? pName : null,
                        AttemptedChannelId = x.AttemptedChannelId,
                        AttemptedChannelName = x.AttemptedChannelId.HasValue && channelsMap.TryGetValue(x.AttemptedChannelId.Value, out var cName) ? cName : null,
                        AttemptedBudget = x.AttemptedBudget,
                        AttemptedTypeLead = x.AttemptedTypeLead?.ToString(),
                        AttemptedAssignedEmployeeId = x.AttemptedAssignedEmployeeId,
                        AttemptedAssignedEmployeeName = !string.IsNullOrEmpty(x.AttemptedAssignedEmployeeId) && employeesMap.TryGetValue(x.AttemptedAssignedEmployeeId, out var empName) ? empName : null,
                        Status = x.Status.ToString(),
                        CreatedAt = x.CreatedAt,
                        DuplicateLeadId = x.DuplicateLeadId,
                    })
                    .ToList();

                return new PendingDuplicateDto
                {
                    Id = latestPending.Id,
                    LeadId = latestPending.LeadId,
                    LeadName = lead?.Name ?? string.Empty,
                    PhoneNumber = lead?.PhoneNumber ?? string.Empty,
                    ProjectName = lead?.ProjectLeads.FirstOrDefault()?.Project?.Name,
                    ChannelId = lead?.ChannelId,
                    ChannelName = lead?.Channel?.Name,
                    CurrentEmployeeId = lead?.EmployeeId,
                    CurrentEmployeeName = lead?.Employee?.Name,
                    LeadCreatedAt = lead?.Created ?? latestPending.CreatedAt,
                    AttemptedByEmployeeId = latestPending.AttemptedByEmployeeId,
                    AttemptedByName = latestPending.AttemptedByEmployee?.Name,
                    AttemptedByRole = latestPending.AttemptedByEmployee?.Role.ToString(),
                    AttemptedAssignedEmployeeId = latestPending.AttemptedAssignedEmployeeId,
                    AttemptedAssignedEmployeeName = !string.IsNullOrEmpty(latestPending.AttemptedAssignedEmployeeId) && employeesMap.TryGetValue(latestPending.AttemptedAssignedEmployeeId, out var latestEmpName) ? latestEmpName : null,
                    CreatedAt = latestPending.CreatedAt,
                    AttemptsCount = allAttemptsForLead.Count,
                    Attempts = allAttemptsForLead,
                };
            })
            .OrderByDescending(x => x.CreatedAt)
            .ToList();
        }

        public async Task<List<LeadComparisonDto>> ListDuplicateLeadsByProjectIdsAsync(List<int> projectIds, DateTime? startDate , DateTime? endDate)
        {
            var duplicates = await leadDuplicateRepository.GetDuplicatesByProjectIdsAsync(projectIds, startDate, endDate);
            
            return duplicates.Select(d => new LeadComparisonDto
            {
                OriginalLeadId = d.LeadId,
                DuplicateLeadId = d.DuplicateLeadId,
                OriginalLead = new LeadDto
                {
                    Id = d.Lead.Id,
                    Name = d.Lead.Name,
                    PhoneNumber = d.Lead.PhoneNumber,
                    EmployeeId = d.Lead.EmployeeId,
                    ChannelId = d.Lead.ChannelId,
                    Created = d.Lead.Created
                },
                DuplicateLead = new LeadDto
                {
                    Id = d.DuplicateLead!.Id,
                    Name = d.DuplicateLead.Name,
                    PhoneNumber = d.DuplicateLead.PhoneNumber,
                    EmployeeId = d.DuplicateLead.EmployeeId,
                    ChannelId = d.DuplicateLead.ChannelId,
                    Created = d.DuplicateLead.Created
                }
            }).ToList();

        }

        public async Task DeleteDuplicateAsync(int duplicateLeadId)
        {
            await leadDuplicateRepository.DeleteAsync(duplicateLeadId);
        }

        public async Task ReviewDuplicateLead(int duplicateLeadId, DuplicateAction action, string NewSalesRepId, int? channelId = null)
        {
            var handler = _duplicationHandlers.FirstOrDefault(h => h.Action == action);
            if (handler == null)
            {
                throw new ArgumentException("No handler found for the specified duplicate action.");
            }

            await handler.HandleDuplicateLead(duplicateLeadId, NewSalesRepId, channelId);
        }
    }

}
