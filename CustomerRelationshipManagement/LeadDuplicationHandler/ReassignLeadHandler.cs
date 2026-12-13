using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Repositories;
using CustomerRelationshipManagement.Sevices;

namespace CustomerRelationshipManagement.LeadDuplicationHandler
{
    public class ReassignLeadHandler(
        ILeadDuplicateRepository leadDuplicateRepository,
        ILeadRepository leadRepository,
        IEmployeeService employeeService,
        IleadHistoryService leadHistoryService,
        IChannelRepository channelRepository) : ILeadDuplicationHandler
    {
        public DuplicateAction Action => DuplicateAction.ReassignToAnotherSalesRep;
        public async Task HandleDuplicateLead(int duplicateLeadId, string newSalesRepId, int? channelId = null)
        {
           var duplicateLead = await leadDuplicateRepository.GetByIdAsync(duplicateLeadId);
            if (duplicateLead == null)
            {
                throw new Exception("Duplicate lead not found.");
            }

            if (duplicateLead.Status != DuplicateStatus.Pending)
                throw new InvalidOperationException(
                    "Duplicate request already processed.");

            var leadId = duplicateLead.LeadId;
           
            var newSalesRep = await employeeService.GetByIdAsync(newSalesRepId);
           
            if (newSalesRep == null)
            {
                throw new Exception("New sales representative not found.");
            }
            var lead = await leadRepository.GetByIdAsync(leadId);
          
            if (lead == null)
            {
                throw new Exception("Lead not found.");
            }
            var oldEmployeeId = lead.EmployeeId;
            var oldChannelId = lead.ChannelId;
            var targetChannelId = (channelId.HasValue && channelId.Value > 0)
                ? channelId.Value
                : duplicateLead.AttemptedChannelId;

            if (targetChannelId.HasValue && targetChannelId.Value > 0 && lead.ChannelId != targetChannelId.Value)
            {
                var channels = await channelRepository.GetAllAsync();
                var oldChName = channels.FirstOrDefault(c => c.Id == oldChannelId)?.Name ?? oldChannelId.ToString();
                var newChName = channels.FirstOrDefault(c => c.Id == targetChannelId.Value)?.Name ?? targetChannelId.Value.ToString();

                lead.ChannelId = targetChannelId.Value;
                await leadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
                {
                    LeadId = lead.Id,
                    Action = LeadHistoryAction.Update,
                    PropetyName = "Channel",
                    OldValue = oldChName,
                    NewValue = newChName,
                });
            }

            if (!string.IsNullOrWhiteSpace(duplicateLead.AttemptedName))
                lead.Name = duplicateLead.AttemptedName;
            if (duplicateLead.AttemptedBudget.HasValue)
                lead.Budget = duplicateLead.AttemptedBudget;
            if (duplicateLead.AttemptedTypeLead.HasValue)
                lead.TypeLead = duplicateLead.AttemptedTypeLead.Value;

            lead.EmployeeId = newSalesRepId;
         
            duplicateLead.Status = DuplicateStatus.Reassigned;
           
            lead.Assigned = DateTime.UtcNow;

            var attemptedByEmp = !string.IsNullOrEmpty(duplicateLead.AttemptedByEmployeeId)
                ? await employeeService.GetByIdAsync(duplicateLead.AttemptedByEmployeeId)
                : null;
            var currentUser = await employeeService.GetCurrentUserAsync();

            if (attemptedByEmp != null && attemptedByEmp.Id != currentUser.Id && attemptedByEmp.Id != newSalesRepId)
            {
                await leadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
                {
                    LeadId = lead.Id,
                    Action = LeadHistoryAction.Update,
                    PropetyName = "DuplicateAssign",
                    OldValue = attemptedByEmp.FullName,
                    NewValue = newSalesRepId,
                });
            }
            else
            {
                await leadHistoryService.CreateChangeHistory(new CreateLeadHistoryDto
                {
                    LeadId = lead.Id,
                    Action = LeadHistoryAction.Update,
                    PropetyName = "EmployeeId",
                    OldValue = oldEmployeeId,
                    NewValue = newSalesRepId,
                });
            }

            await leadRepository.SaveChangesAsync();


        }
    }
}
