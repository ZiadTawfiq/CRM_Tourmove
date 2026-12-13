using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;

namespace CustomerRelationshipManagement.Caching
{
    public class CachingLeadDuplicateService : IleadDuplicateService
    {
        private readonly IleadDuplicateService _duplicateService;
        private IMemoryCache _cache;
        public CachingLeadDuplicateService(IleadDuplicateService duplicateService, IMemoryCache cache)
        {
             _duplicateService = duplicateService;
             _cache = cache;
        }
        public Task DeleteDuplicateAsync(int duplicateLeadId)
        {
        }

        public Task<int> DuplicateLead(int leadId, CreateLeadDto? attemptedLead = null)
        {
            throw new NotImplementedException();
        }

        public Task<List<PendingDuplicateDto>> GetPendingDuplicatesForCurrentUserAsync()
        {
            throw new NotImplementedException();
        }

        public Task<List<LeadComparisonDto>> ListDuplicateLeadsByProjectIdsAsync(List<int> projectIds, DateTime? startDate, DateTime? endDate)
        {
            throw new NotImplementedException();
        }

        public Task ReviewDuplicateLead(int duplicateLeadId, DuplicateAction action, string NewSalesRepId, int? channelId = null)
        {
            throw new NotImplementedException();
        }
    }
}
