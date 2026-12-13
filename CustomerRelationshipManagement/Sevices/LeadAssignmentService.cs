using CustomerRelationshipManagement.Design;
using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Repositories;

namespace CustomerRelationshipManagement.Sevices
{
    public class LeadAssignmentService(ILeadRepository repository , IleadHistoryService ileadHistoryService , IUnitOfWork unitOfWork) : ILeadAssignmentService
    {
        public async Task Assign(List<int> leadsId, string salesRepId)
        {
            await unitOfWork.BeginTransactionAsync();

            try
            {
                var leads = await repository.GetLeadsByIdsAsync(leadsId);
                var Histories = new List<CreateLeadHistoryDto>(); 
                foreach (var lead in leads)
                {
                    var oldValue = lead.EmployeeId;
                    var newValue = salesRepId;

                    if (oldValue == newValue)
                        continue;

                    lead.EmployeeId = newValue;

                    Histories.Add(new CreateLeadHistoryDto
                    {
                        LeadId = lead.Id,
                        OldValue = oldValue,
                        NewValue = newValue,
                        Action = LeadHistoryAction.Update,
                        PropetyName = "EmployeeId"

                    });
                }
                await ileadHistoryService.CreateChangeHistories(Histories);
                await unitOfWork.SaveChangesAsync();
                await unitOfWork.CommitAsync();
            }
            catch
            {
                await unitOfWork.RollbackAsync();
                throw;
            }
        }
    
    }
}
