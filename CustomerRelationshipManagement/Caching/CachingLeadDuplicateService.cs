using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.Extensions.Caching.Memory;

namespace CustomerRelationshipManagement.Caching
{
    public class CachingLeadDuplicateService : IleadDuplicateService
    {
        private readonly IleadDuplicateService _duplicateService;
        private readonly IMemoryCache _cache;
        private readonly ICacheVersionManager _cacheVersionManager;
        private readonly IEmployeeService _employeeService;
        private readonly ISingleFlightService<List<PendingDuplicateDto>> _singleFlightService;
        private readonly ISingleFlightService<List<LeadComparisonDto>> _singleFlightComparisons;

        public CachingLeadDuplicateService(
            IleadDuplicateService duplicateService,
            IMemoryCache cache,
            ICacheVersionManager cacheVersionManager,
            IEmployeeService employeeService,
            ISingleFlightService<List<PendingDuplicateDto>> singleFlightService,
            ISingleFlightService<List<LeadComparisonDto>> singleFlightComparisons)
        {
            _duplicateService = duplicateService;
            _cache = cache;
            _cacheVersionManager = cacheVersionManager;
            _employeeService = employeeService;
            _singleFlightService = singleFlightService;
            _singleFlightComparisons = singleFlightComparisons;
        }

        private async Task<List<PendingDuplicateDto>> GetOrSetDuplicatesAsync(
            string cacheKey,
            Func<Task<List<PendingDuplicateDto>>> factory,
            TimeSpan ttl)
        {
            if (_cache.TryGetValue(cacheKey, out List<PendingDuplicateDto>? cached) && cached != null)
            {
                return cached;
            }

            return await _singleFlightService.ExecuteAsync(cacheKey, async () =>
            {
                if (_cache.TryGetValue(cacheKey, out List<PendingDuplicateDto>? existing) && existing != null)
                {
                    return existing;
                }

                var result = await factory();
                _cache.Set(cacheKey, result, ttl);
                return result;
            });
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
            return await GetOrSetDuplicatesAsync(
                cacheKey,
                () => _duplicateService.GetPendingDuplicatesForCurrentUserAsync(),
                TimeSpan.FromMinutes(5));
        }

        public async Task<List<LeadComparisonDto>> ListDuplicateLeadsByProjectIdsAsync(
            List<int> projectIds,
            DateTime? startDate,
            DateTime? endDate)
        {
            var currentUser = await _employeeService.GetCurrentUserAsync();
            var projectsKey = string.Join("_", (projectIds ?? new List<int>()).OrderBy(x => x));
            var cacheKey = $"LeadComparison_{currentUser.Id}_{projectsKey}_{startDate?.ToString("O") ?? "null"}_{endDate?.ToString("O") ?? "null"}_v{_cacheVersionManager.GetVersion(CacheGroups.DuplicateLeads)}";
            if (_cache.TryGetValue(cacheKey, out List<LeadComparisonDto>? cached) && cached != null)
            {
                return cached;
            }

            return await _singleFlightComparisons.ExecuteAsync(cacheKey, async () =>
            {
                if (_cache.TryGetValue(cacheKey, out List<LeadComparisonDto>? existing) && existing != null)
                {
                    return existing;
                }

                var result = await _duplicateService.ListDuplicateLeadsByProjectIdsAsync(projectIds ?? new List<int>(), startDate, endDate);
                _cache.Set(cacheKey, result, TimeSpan.FromMinutes(5));
                return result;
            });
        }

        public async Task ReviewDuplicateLead(int duplicateLeadId, DuplicateAction action, string NewSalesRepId, int? channelId = null)
        {
            await _duplicateService.ReviewDuplicateLead(duplicateLeadId, action, NewSalesRepId, channelId);
            _cacheVersionManager.Invalidate(CacheGroups.DuplicateLeads);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);
        }
    }
}
