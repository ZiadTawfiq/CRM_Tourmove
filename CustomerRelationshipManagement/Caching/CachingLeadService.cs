using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Sevices;
using Microsoft.Extensions.Caching.Memory;

namespace CustomerRelationshipManagement.Caching
{
    public class CachingLeadService : ILeadService
    {
        private readonly ILeadService _inner;
        private readonly IMemoryCache _cache;
        private readonly ICacheVersionManager _cacheVersionManager;
        private readonly IEmployeeService _employeeService;
        public CachingLeadService(ILeadService inner, IMemoryCache cache, ICacheVersionManager cacheVersionManager , IEmployeeService employeeService)
        {
            _inner = inner;
            _cache = cache;
            _cacheVersionManager = cacheVersionManager;
            _employeeService = employeeService;
        }

        public async Task AssignLeadsToSalesRep(List<int> leadIds, string salesRepId)
        {   // No need to cache this method, as it modifies the state of the leads and should be executed directly on the underlying service.
            await _inner.AssignLeadsToSalesRep(leadIds, salesRepId);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);
        }

        public async Task<LeadDto> CreateAsync(CreateLeadDto createLeadDto, int groupId)
        {
            // no need to cache this method, as it modifies the state of the leads and should be executed directly on the underlying service.
            var lead = await _inner.CreateAsync(createLeadDto, groupId);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);
            return lead;
        }

        public async Task DeleteAsync(int id)
        {

            await _inner.DeleteAsync(id);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);

        }

        public async Task<List<LeadDto>> FilterLeads(LeadFilterDto filterDto)
        {
            var cache_key = $"filter_{GenerateFilterCacheKey(filterDto)}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}"; // Create a unique cache key based on the filter criteria
            if (_cache.TryGetValue(cache_key, out List<LeadDto>? cachedLeads) && cachedLeads != null)
            {
                return cachedLeads;
            }
            var leads = await _inner.FilterLeads(filterDto);
            _cache.Set(cache_key, leads,
                TimeSpan.FromMinutes(5)); // Cache the result for future requests
            return leads;
        }

        public async Task<IEnumerable<LeadDto>> GetAllAsync()
        {
            var cache_key = $"all_leads_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}"; // Create a unique
            if (!_cache.TryGetValue(cache_key, out IEnumerable<LeadDto>?cachedLeads) || cachedLeads == null)
            {
                cachedLeads = await _inner.GetAllAsync();
                _cache.Set(cache_key, cachedLeads, TimeSpan.FromMinutes(5));
            }
            return cachedLeads;
        }

        public async Task<LeadDto?> GetByIdAsync(int id)
        {
          
            var cache_key = $"lead_{id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            if(!_cache.TryGetValue(cache_key, out LeadDto? cachedLead))
            {

                cachedLead = await _inner.GetByIdAsync(id);
                _cache.Set(cache_key, cachedLead, TimeSpan.FromMinutes(5)); // Cache the result for future requests

            }
            return cachedLead;
        }

        public Task<List<LeadComparisonDto>> GetLeadsThatSalesTriedToDublicateByProject(List<int> ProjectIds, DateTime? startDate, DateTime? endDate)
        {
            throw new NotImplementedException();
        }

        public async Task<bool> GetLeadsForSalesRep(string phoneNumber)
        {
              throw new NotImplementedException();
        }

        public Task SaveChangesAsync()
        {
            throw new NotImplementedException();
        }

        public async Task<List<LeadDto>> SearchByPhoneNumber(string phoneNumber)
        {
            var cacheKey = $"Leads_{phoneNumber}";

            if(_cache.TryGetValue(cacheKey , out List<LeadDto> leads))
            {
                leads = await _inner.SearchByPhoneNumber(phoneNumber);
                _cache.Set(cacheKey, leads, TimeSpan.FromMinutes(15)); 
            }
            return leads; 


        }

        public async Task UpdateAsync(UpdateLeadDto updateLeadDto)
        {
            var cacheKey = $"lead_{updateLeadDto.Id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";

            await _inner.UpdateAsync(updateLeadDto);

            _cacheVersionManager.Invalidate(CacheGroups.Leads);
        }

        public async Task UpdateLeadStatus(int leadId, Status status, CreateCommentDto notes)
        {
            var cacheKey = $"lead_{leadId}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";

            await _inner.UpdateLeadStatus(leadId, status, notes); 

            _cacheVersionManager.Invalidate(CacheGroups.Leads);

        }

        private string GenerateFilterCacheKey(LeadFilterDto filter)
        {
            var filterKey = string.Join("_",
                $"Phone:{filter.PhoneNumber}",
                $"Status:{string.Join(",", filter.Status?.OrderBy(x => x) ?? Enumerable.Empty<Status>())}",
                $"Type:{filter.TypeLead}",
                $"Projects:{string.Join(",", filter.ProjectIds?.OrderBy(x => x) ?? Enumerable.Empty<int>())}",
                $"Channels:{string.Join(",", filter.ChannelId?.OrderBy(x => x) ?? Enumerable.Empty<int>())}",
                $"Employees:{string.Join(",", filter.EmployeeIds?.OrderBy(x => x) ?? Enumerable.Empty<string>())}",
                $"CreatedFrom:{filter.CreatedFrom:O}",
                $"CreatedTo:{filter.CreatedTo:O}",
                $"AssignedFrom:{filter.AssignedFrom:O}",
                $"AssignedTo:{filter.AssignedTo:O}"
            );

            return filterKey;
        }

        public async Task<List<LeadDto>> GetLeadsForSalesRep()
        {
            var user = await _employeeService.GetCurrentUserAsync();

            var cacheKey = $"LeadsForSalesRep_{user.Id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            if (_cache.TryGetValue(cacheKey, out List<LeadDto>? leads) && leads != null )
            {
                return leads;
            }

            leads = await _inner.GetLeadsForSalesRep();
            _cache.Set(cacheKey, leads, TimeSpan.FromMinutes(5));
            return leads;
        }

        public async Task<List<LeadDto>> GetLeadsForTeamLeader()
        {
            var user = await _employeeService.GetCurrentUserAsync();
            var cacheKey = $"LeadsForTeamLeader_{user.Id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            if (_cache.TryGetValue(cacheKey, out List<LeadDto>? leads) && leads != null)
            {
                return leads;
            }  
            leads = await _inner.GetLeadsForTeamLeader();
            _cache.Set(cacheKey, leads, TimeSpan.FromMinutes(5));
            return leads;


        }
    }
}
