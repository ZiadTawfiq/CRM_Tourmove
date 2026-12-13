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
        private readonly ICacheVersionManager _cacheVersionManager;
        private readonly IEmployeeService _employeeService;
        public CachingLeadDuplicateService(IleadDuplicateService duplicateService, IMemoryCache cache, ICacheVersionManager cacheVersionManager)
        {
             _duplicateService = duplicateService;
             _cache = cache;
             _cacheVersionManager = cacheVersionManager;
        }
        public async Task DeleteDuplicateAsync(int duplicateLeadId)
        {
            await _duplicateService.DeleteDuplicateAsync(duplicateLeadId);
            _cacheVersionManager.Invalidate(CacheGroups.DuplicateLeads);
        }

        public async Task<int> DuplicateLead(int leadId, CreateLeadDto? attemptedLead = null)
        {
            var result = await _duplicateService.DuplicateLead(leadId, attemptedLead);
            _cacheVersionManager.Invalidate(CacheGroups.DuplicateLeads);
            return result;
        }

        public async Task<List<PendingDuplicateDto>> GetPendingDuplicatesForCurrentUserAsync()
        {
            var currentUser = await _employeeService.GetCurrentUserAsync();
            var cacheKey = $"PendingDup_{currentUser.Id}_v{_cacheVersionManager.GetVersion(CacheGroups.DuplicateLeads)}";
            if(!_cache.TryGetValue(cacheKey, out List<PendingDuplicateDto>? pendingDuplicates) && pendingDuplicates!= null)
            {
                pendingDuplicates = await _duplicateService.GetPendingDuplicatesForCurrentUserAsync();
                _cache.Set(cacheKey, pendingDuplicates, TimeSpan.FromMinutes(5));
            }
            return pendingDuplicates;
        }

        public async Task<List<LeadComparisonDto>> ListDuplicateLeadsByProjectIdsAsync(List<int> projectIds, DateTime? startDate, DateTime? endDate)
        {
            var cacheKey = $"LeadComparison_{string.Join("_", projectIds)}_v{_cacheVersionManager.GetVersion(CacheGroups.DuplicateLeads)}";
            if(!_cache.TryGetValue(cacheKey, out List<LeadComparisonDto>? leadComparisons))
            {
                leadComparisons = await _duplicateService.ListDuplicateLeadsByProjectIdsAsync(projectIds, startDate, endDate);
                _cache.Set(cacheKey, leadComparisons, TimeSpan.FromMinutes(5));
            }
            return leadComparisons;
        }

        public async Task ReviewDuplicateLead(int duplicateLeadId, DuplicateAction action, string NewSalesRepId, int? channelId = null)
        {
            await _duplicateService.ReviewDuplicateLead(duplicateLeadId, action, NewSalesRepId, channelId);
            _cacheVersionManager.Invalidate(CacheGroups.DuplicateLeads);
        }
        }
    }
}
