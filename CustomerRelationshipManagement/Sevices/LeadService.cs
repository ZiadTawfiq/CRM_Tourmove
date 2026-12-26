using CustomerRelationshipManagement.Design;
using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.LeadStatusHandler;
using CustomerRelationshipManagement.Pagination;
using CustomerRelationshipManagement.Repositories;
using Microsoft.EntityFrameworkCore;
using static Microsoft.EntityFrameworkCore.DbLoggerCategory;

namespace CustomerRelationshipManagement.Sevices
{
    // <summary> cohesive service for managing leads, including creation, deletion, filtering, and status updates
    // and apply strategy pattern for handling different lead statuses. It also includes functionality for assigning leads to sales representatives and managing duplicate leads.
    // and implement OCP and seperate concerns  </summary>
    public class LeadService(ILeadRepository repository, IUnitOfWork _unitOfWork, IleadHistoryService ileadHistoryService, IProjectRepository projectRepository, IGroupRepository groupRepository, IEnumerable<ILeadStatusHandler> statusHandlers, ILeadAssignmentService leadAssignmentService, IEmployeeService employeeService, IleadDuplicateService leadDuplicateService) : ILeadService
    {
        private readonly IEnumerable<ILeadStatusHandler> _statusHandlers = statusHandlers;

        
        public async Task<LeadDto> CreateAsync(
            CreateLeadDto createLeadDto,
            int groupId)
        {
            var loginUser = await employeeService.GetCurrentUserAsync();
            var group = await groupRepository.GetByIdAsync(groupId);

            // Admin and Marketer have cross-group access; TeamLeader/SalesRep must belong to the group.
            var belongsToGroup = loginUser.GroupId == groupId ||
                (group != null && (group.TeamLeadersIds.Contains(loginUser.Id) || group.EmployeesIds.Contains(loginUser.Id)));

            if (loginUser.Role != Role.Admin &&
                loginUser.Role != Role.Marketer &&
                !belongsToGroup)
            {
                throw new UnauthorizedAccessException(
                    "You are not allowed to access this group.");
            }

            if (string.IsNullOrWhiteSpace(createLeadDto.Name))
                throw new ArgumentException("Name is required.");

            if (string.IsNullOrWhiteSpace(createLeadDto.PhoneNumber))
                throw new ArgumentException("Phone number is required.");

            if (createLeadDto.ProjectId <= 0)
                throw new ArgumentException("Project is required.");

            if (!createLeadDto.ChannelId.HasValue || createLeadDto.ChannelId.Value <= 0)
                throw new ArgumentException("Channel is required.");

            if (!Enum.IsDefined(typeof(TypeLead), createLeadDto.TypeLead))
                throw new ArgumentException("Lead type is required.");

            // SalesRep is always assigned their own leads; Marketer gets the lead if unassigned.
            if (loginUser.Role == Role.SalesRep)
            {
                createLeadDto.EmployeeId = loginUser.Id;
            }
            else if (loginUser.Role == Role.Marketer && string.IsNullOrWhiteSpace(createLeadDto.EmployeeId))
            {
                createLeadDto.EmployeeId = loginUser.Id;
            }
            else if (string.IsNullOrWhiteSpace(createLeadDto.EmployeeId))
            {
                throw new ArgumentException("Employee assignment is required.");
            }

            // Check if the phone number exists in the requested group.
            var existingLead = await repository.GetLeadByPhoneNumberAndGroupId(
                createLeadDto.PhoneNumber, groupId);

            // Duplicate found in the same group.
            if (existingLead != null)
            {
                // If the lead is already assigned to the current user, do not create a duplicate record.
                if (existingLead.EmployeeId == loginUser.Id)
                {
                    throw new InvalidOperationException(
                        "هذا العميل مسجل معك بالفعل، لا يمكن إضافته كتكرار.");
                }

                // SalesRep and Marketer cannot create duplicate leads directly; add to duplicates queue.
                if (loginUser.Role == Role.SalesRep || loginUser.Role == Role.Marketer)
                {
                    await leadDuplicateService.DuplicateLead(existingLead.Id, createLeadDto);

                    throw new InvalidOperationException(
                        "هذا الرقم مسجل بالفعل، سيتم مراجعة العميل.");
                }

                // Admin and TeamLeader can review the duplicate.
                if (loginUser.Role == Role.Admin ||
                    loginUser.Role == Role.TeamLeader)
                {
                    // Create duplicate request and get its ID.
                    var duplicateRequestId =
                        await leadDuplicateService.DuplicateLead(existingLead.Id, createLeadDto);
                    if (createLeadDto.EmployeeId == null)
                    {
                        throw new InvalidOperationException(
                            "Employee ID is required for reviewing duplicate leads.");
                    }
                    // Execute the selected action.
                    await leadDuplicateService.ReviewDuplicateLead(
                        duplicateRequestId,
                        createLeadDto.Action,
                        createLeadDto.EmployeeId);

                    throw new InvalidOperationException(
                        "Duplicate lead has been processed.");
                }
            }

            // No duplicate found in the requested group.
            var newLead = new Lead
            {
                Name = createLeadDto.Name,
                PhoneNumber = createLeadDto.PhoneNumber,
                EmployeeId = createLeadDto.EmployeeId,
                ChannelId = createLeadDto.ChannelId.Value,
                Budget = createLeadDto.Budget,
                Status = Status.FreshLead,
                TypeLead = createLeadDto.TypeLead,
                Created = DateTime.UtcNow,
                Assigned = !string.IsNullOrWhiteSpace(createLeadDto.EmployeeId) ? DateTime.UtcNow : null,

                LeadGroups = new List<LeadGroup>
        {
            new LeadGroup
            {
                GroupId = groupId,
                PhoneNumber = createLeadDto.PhoneNumber
            }
        },

                ProjectLeads = new List<ProjectLead>
        {
            new ProjectLead
            {
                ProjectId = createLeadDto.ProjectId
            }
        }
            };

            await repository.CreateAsync(newLead);

            await ileadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
            {
                LeadId = newLead.Id,
                Action = LeadHistoryAction.Create,
                PropetyName = "Lead",
                NewValue = newLead.Name,
            });
            if (!string.IsNullOrWhiteSpace(newLead.EmployeeId) && newLead.EmployeeId != loginUser.Id)
            {
                await ileadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
                {
                    LeadId = newLead.Id,
                    Action = LeadHistoryAction.Update,
                    PropetyName = "EmployeeId",
                    OldValue = null,
                    NewValue = newLead.EmployeeId,
                });
            }
            await _unitOfWork.SaveChangesAsync();

            var createdLead = await repository.GetByIdAsync(newLead.Id) ?? newLead;
            return MapToDto(createdLead);
        }

        public async Task DeleteAsync(int id)
        {
            await repository.DeleteAsync(id);
        }


        public async Task<List<LeadDto>> FilterLeads(LeadFilterDto filterDto)
        {
            var query = repository.GetLeadsQuery();

            if (filterDto.Status?.Any() == true)
                query = query.Where(l => filterDto.Status.Contains(l.Status));

            if (filterDto.PhoneNumber != null)
                query = query.Where(l => l.PhoneNumber.Contains(filterDto.PhoneNumber));

            if (filterDto.ProjectIds?.Any() == true)
                query = query.Where(l =>
                    l.ProjectLeads.Any(p => filterDto.ProjectIds.Contains(p.ProjectId)));

            var leads = await query.ToListAsync();

            return leads.Select(MapToDto).ToList();
        }
        

        public async Task<IEnumerable<LeadDto>> GetAllAsync()
        {
            var leads = await repository.GetAllAsync();
            return leads.Select(MapToDto);
        }

        public async Task<LeadDto?> GetByIdAsync(int id)
        {
            var lead = await repository.GetByIdAsync(id);
            return lead != null ? MapToDto(lead) : null;
        }


        public async Task<List<LeadDto>> SearchByPhoneNumber(string phoneNumber)
        {
            var leads = await repository.SearchByPhoneNumber(phoneNumber);

            return leads.Select(MapToDto).ToList();
        }

        public async Task UpdateAsync(UpdateLeadDto dto)
        {
            var lead = await repository.GetByIdAsync(dto.Id);
        
            if (lead == null)
                throw new KeyNotFoundException("Lead not found");

            var oldEmployeeId = lead.EmployeeId;

            // Update basic information
            lead.Name = dto.Name;
            lead.PhoneNumber = dto.PhoneNumber;
            lead.Budget = dto.Budget;
            lead.EmployeeId = dto.EmployeeId;
            if (oldEmployeeId != dto.EmployeeId)
            {
                lead.Assigned = string.IsNullOrWhiteSpace(dto.EmployeeId) ? null : DateTime.UtcNow;
                await ileadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
                {
                    LeadId = lead.Id,
                    Action = LeadHistoryAction.Update,
                    PropetyName = "EmployeeId",
                    OldValue = oldEmployeeId,
                    NewValue = dto.EmployeeId,
                });
            }
            if (dto.ChannelId.HasValue && dto.ChannelId.Value > 0)
                lead.ChannelId = dto.ChannelId.Value;
            lead.TypeLead = dto.TypeLead;

            // Change specific project only when the project actually changed
            if (dto.OldProjectId.HasValue && dto.NewProjectId.HasValue && dto.OldProjectId.Value != dto.NewProjectId.Value)
            {
                var leadProject = lead.ProjectLeads
                    .FirstOrDefault(lp => lp.ProjectId == dto.OldProjectId.Value);

                if (leadProject == null)
                    throw new ArgumentException("Lead is not associated with this project");

                var newProjectExists = await projectRepository.CheckExistenceProject(dto.NewProjectId.Value);

                if (!newProjectExists)
                    throw new KeyNotFoundException("New project not found");

                var alreadyLinked = lead.ProjectLeads
                    .Any(lp => lp.ProjectId == dto.NewProjectId.Value);

                if (alreadyLinked)
                    throw new ArgumentException("Lead is already associated with this project");

                // ProjectLead uses composite PK (ProjectId, LeadId), so replace instead of mutating key
                lead.ProjectLeads.Remove(leadProject);
                lead.ProjectLeads.Add(new ProjectLead
                {
                    LeadId = lead.Id,
                    ProjectId = dto.NewProjectId.Value
                });
            }

            lead.Updated = DateTime.UtcNow;


            await repository.SaveChangesAsync();
        }

        public async Task UpdateLeadStatus(int leadId, Status status, CreateCommentDto notes)
        {
            await _unitOfWork.BeginTransactionAsync();
            try
            {
                var lead = await repository.GetByIdAsync(leadId);
                if (lead == null)
                {
                    throw new Exception($"Lead with ID {leadId} not found.");
                }
                var oldStatus = lead.Status.ToString();

                var statusHandler = _statusHandlers.FirstOrDefault(h => h.status == status);
                if (statusHandler == null)
                {
                    throw new Exception($"No handler found for status {status}.");
                }
                await statusHandler.HandleAsync(lead, notes);

                await ileadHistoryService.CreateChangeHistory(
                    new CreateLeadHistoryDto
                    {
                        Action = LeadHistoryAction.Update,
                        PropetyName = "Status",
                        LeadId = leadId,
                        OldValue = oldStatus,
                        NewValue = status.ToString(),
                    });

                await _unitOfWork.SaveChangesAsync();
                await _unitOfWork.CommitAsync(); 
            
            }
            catch
            {
                await _unitOfWork.RollbackAsync();
                throw;


            }

        }
        private static LeadDto MapToDto(Lead lead)
        {
            var latestDuplicate = lead.LeadDuplicates?
                .OrderByDescending(d => d.CreatedAt)
                .FirstOrDefault();

            return new LeadDto
            {
                Id = lead.Id,
                Name = lead.Name,
                PhoneNumber = lead.PhoneNumber,
                Status = lead.Status,
                ProjectId = lead.ProjectLeads.FirstOrDefault()?.ProjectId ?? 0,
                ProjectNames = lead.ProjectLeads
                    .Where(lp => lp.Project != null)
                    .Select(lp => lp.Project.Name)
                    .ToList(),
                EmployeeId = lead.EmployeeId,
                EmployeeName = lead.Employee?.Name,
                ChannelId = lead.ChannelId,
                ChannelName = lead.Channel?.Name,
                Budget = lead.Budget,
                TypeLead = lead.TypeLead,
                Created = lead.Created,
                Updated = lead.Updated ?? lead.Created,
                Assigned = lead.Assigned,
                IsDuplicated = lead.IsDuplicated,
                DuplicateAttemptedByRole = latestDuplicate?.AttemptedByEmployee?.Role.ToString(),
                DuplicateAttemptedById = latestDuplicate?.AttemptedByEmployeeId,
                Comments = lead.Comments?
                    .OrderByDescending(c => c.CreatedAt)
                    .Select(c => new CommentDto
                    {
                        Id = c.Id,
                        Text = c.Text ?? string.Empty,
                        CreatedAt = c.CreatedAt,
                        EmployeeId = c.EmployeeId,
                        EmployeeName = c.Employee?.Name,
                        LeadId = c.LeadId,
                    })
                    .ToList(),
            };
        }

        public async Task SaveChangesAsync()
        {
          await repository.SaveChangesAsync();
        }

        public async Task AssignLeadsToSalesRep(List<int> leadIds, string salesRepId)
        {
           await leadAssignmentService.Assign(leadIds, salesRepId);
        }

        public async Task<List<LeadComparisonDto>> GetLeadsThatSalesTriedToDublicateByProject(List<int> ProjectIds, DateTime? startDate, DateTime? endDate)
        {
            return await leadDuplicateService.ListDuplicateLeadsByProjectIdsAsync(ProjectIds, startDate, endDate);
        }

        public async Task<List<LeadDto>> GetLeadsForSalesRep()
        {

            var user = await employeeService.GetCurrentUserAsync();

            var leads = await repository.GetLeadsForSalesRep(user.Id);

            return leads.Select(MapToDto).ToList();

        }

        public async Task<List<LeadDto>> GetLeadsForTeamLeader()
        {
            var user = await employeeService.GetCurrentUserAsync(); 
            if (user.Role != Role.TeamLeader)
            {
                throw new UnauthorizedAccessException("Only Team Leaders Or Admins can access this method.");
            }
            var groups = await groupRepository.GetGroupsForTeamLeaderAsync(user.Id);
            
            var leads = await repository.GetLeadsForTeamLeader(groups);
            return leads.Select(MapToDto).ToList();
        }

        public async Task<PagedResult<LeadDto>> GetPagedAsync(int pageNumber = 1, int pageSize = 10)
        {
            pageNumber = pageNumber <= 0 ? 1 : pageNumber;
            pageSize = pageSize <= 0 ? 10 : Math.Min(pageSize, 100);

            var user = await employeeService.GetCurrentUserAsync();
            string? salesRepUserId = null;
            List<int>? teamLeaderGroupIds = null;
            bool campaignOnly = false;

            if (user.Role == Role.SalesRep)
            {
                salesRepUserId = user.Id;
            }
            else if (user.Role == Role.TeamLeader)
            {
                var groups = await groupRepository.GetGroupsForTeamLeaderAsync(user.Id);
                if (user.GroupId.HasValue && !groups.Contains(user.GroupId.Value))
                {
                    groups.Add(user.GroupId.Value);
                }
                teamLeaderGroupIds = groups;
            }
            else if (user.Role == Role.Marketer)
            {
                campaignOnly = true;
            }

            var (items, totalItems) = await repository.GetPagedAsync(
                pageNumber,
                pageSize,
                salesRepUserId,
                teamLeaderGroupIds,
                campaignOnly);

            var totalPages = (int)Math.Ceiling((double)totalItems / pageSize);

            return new PagedResult<LeadDto>
            {
                TotalPages = totalPages,
                TotalItems = totalItems,
                Items = items.Select(MapToDto).ToList(),
            };
        }
    }
}
