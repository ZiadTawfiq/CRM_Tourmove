using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Repositories;
using CustomerRelationshipManagement.Sevices;

namespace CustomerRelationshipManagement.LeadDuplicationHandler
{
    public class CreateNewleadHandelr(
        ILeadDuplicateRepository leadDuplicateRepository,
        ILeadRepository leadRepository,
        IEmployeeService employeeService,
        IleadHistoryService leadHistoryService) : ILeadDuplicationHandler
    {
        public DuplicateAction Action => DuplicateAction.CreateNewLead;

        public async Task HandleDuplicateLead(int DuplicateLeadId, string newSalesRepId, int? channelId = null)
        {
            var duplicateLead = await leadDuplicateRepository.GetByIdAsync(DuplicateLeadId);


            if (duplicateLead == null)
            {
                throw new InvalidOperationException(
                  "Duplicate request already processed.");

            }
            if (duplicateLead.Status != DuplicateStatus.Pending)
            {
                throw new ArgumentException($"Lead with ID {DuplicateLeadId} is not a duplicate.");
            }
            var Rep = await employeeService.GetByIdAsync(newSalesRepId);
            if (Rep == null)
            {
                throw new ArgumentException($"Sales representative with ID {newSalesRepId} not found.");
            }
            var lead = await leadRepository.GetByIdAsync(duplicateLead.LeadId);
            if (lead == null)
            {
                throw new ArgumentException($"Lead with ID {duplicateLead.LeadId} not found.");
            }

          var newLead = new Lead
            {
                Name = !string.IsNullOrWhiteSpace(duplicateLead.AttemptedName) ? duplicateLead.AttemptedName : lead.Name,
                PhoneNumber = !string.IsNullOrWhiteSpace(duplicateLead.AttemptedPhoneNumber) ? duplicateLead.AttemptedPhoneNumber : lead.PhoneNumber,
                Budget = duplicateLead.AttemptedBudget ?? lead.Budget,
                ChannelId = (channelId.HasValue && channelId.Value > 0) ? channelId.Value : (duplicateLead.AttemptedChannelId ?? lead.ChannelId),
                TypeLead = duplicateLead.AttemptedTypeLead ?? lead.TypeLead,

                EmployeeId = newSalesRepId,

                Status = Status.FreshLead,
                Created = DateTime.UtcNow,
                Assigned = DateTime.UtcNow,

                LeadGroups = lead.LeadGroups.Select(x => new LeadGroup
                {
                    GroupId = x.GroupId,
                    PhoneNumber = !string.IsNullOrWhiteSpace(duplicateLead.AttemptedPhoneNumber) ? duplicateLead.AttemptedPhoneNumber : x.PhoneNumber
                }).ToList(),

                ProjectLeads = duplicateLead.AttemptedProjectId.HasValue
                    ? new List<ProjectLead> { new ProjectLead { ProjectId = duplicateLead.AttemptedProjectId.Value } }
                    : lead.ProjectLeads.Select(x => new ProjectLead
                    {
                        ProjectId = x.ProjectId,
                    }).ToList()
            };

            await leadRepository.CreateAsync(newLead);

            await leadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
            {
                LeadId = newLead.Id,
                Action = LeadHistoryAction.Create,
                PropetyName = "Lead",
                NewValue = newLead.Name,
            });
            if (!string.IsNullOrWhiteSpace(newLead.EmployeeId))
            {
                await leadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
                {
                    LeadId = newLead.Id,
                    Action = LeadHistoryAction.Update,
                    PropetyName = "EmployeeId",
                    OldValue = null,
                    NewValue = newLead.EmployeeId,
                });
            }

            duplicateLead.Status = DuplicateStatus.Created;
            duplicateLead.DuplicateLeadId = newLead.Id;

            await leadDuplicateRepository.SaveChangesAsync();
        }
    }
}
