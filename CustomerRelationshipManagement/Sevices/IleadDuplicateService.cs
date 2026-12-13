using CustomerRelationshipManagement.Dtos;

namespace CustomerRelationshipManagement.Sevices
{
    public interface IleadDuplicateService
    {
        Task<int> DuplicateLead(int leadId, CreateLeadDto? attemptedLead = null);
        Task ReviewDuplicateLead(int duplicateLeadId, DuplicateAction action, string NewSalesRepId, int? channelId = null);
        Task<List<LeadComparisonDto>> ListDuplicateLeadsByProjectIdsAsync(List<int> projectIds, DateTime? startDate, DateTime? endDate);
        Task<List<PendingDuplicateDto>> GetPendingDuplicatesForCurrentUserAsync();
        Task DeleteDuplicateAsync(int duplicateLeadId);
    }

   
}
