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
        private readonly ISingleFlightService<List<LeadDto>> _singleFlightService;
        private readonly ISingleFlightService<LeadDto?> _singleFlightLead;

        public CachingLeadService(
            ILeadService inner,
            IMemoryCache cache,
            ICacheVersionManager cacheVersionManager,
            IEmployeeService employeeService,
            ISingleFlightService<List<LeadDto>> singleFlightService,
            ISingleFlightService<LeadDto?> singleFlightLead)
        {
            _inner = inner;
            _cache = cache;
            _cacheVersionManager = cacheVersionManager;
            _employeeService = employeeService;
            _singleFlightService = singleFlightService;
            _singleFlightLead = singleFlightLead;
        }

        private async Task<List<LeadDto>> GetOrSetLeadsAsync(string cacheKey, Func<Task<List<LeadDto>>> factory, TimeSpan ttl)
        {
            if (_cache.TryGetValue(cacheKey, out List<LeadDto>? cachedLeads) && cachedLeads != null)
            {
                return cachedLeads;
            }

            return await _singleFlightService.ExecuteAsync(cacheKey, async () =>
            {
                if (_cache.TryGetValue(cacheKey, out List<LeadDto>? existingLeads) && existingLeads != null)
                {
                    return existingLeads;
                }

                var leads = await factory();
                _cache.Set(cacheKey, leads, ttl);
                return leads;
            });
        }

        public async Task AssignLeadsToSalesRep(List<int> leadIds, string salesRepId)
        {
            await _inner.AssignLeadsToSalesRep(leadIds, salesRepId);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);
        }

        public async Task<LeadDto> CreateAsync(CreateLeadDto createLeadDto, int groupId)
        {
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
            var cacheKey = $"filter_{GenerateFilterCacheKey(filterDto)}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            return await GetOrSetLeadsAsync(cacheKey, () => _inner.FilterLeads(filterDto), TimeSpan.FromMinutes(5));
        }

        public async Task<IEnumerable<LeadDto>> GetAllAsync()
        {
            var cacheKey = $"all_leads_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            return await GetOrSetLeadsAsync(cacheKey, async () => (await _inner.GetAllAsync()).ToList(), TimeSpan.FromMinutes(5));
        }

        public async Task<LeadDto?> GetByIdAsync(int id)
        {
            var cacheKey = $"lead_{id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            if (_cache.TryGetValue(cacheKey, out LeadDto? cachedLead) && cachedLead != null)
            {
                return cachedLead;
            }

            return await _singleFlightLead.ExecuteAsync(cacheKey, async () =>
            {
                if (_cache.TryGetValue(cacheKey, out LeadDto? existingLead) && existingLead != null)
                {
                    return existingLead;
                }

                var lead = await _inner.GetByIdAsync(id);
                if (lead != null)
                {
                    _cache.Set(cacheKey, lead, TimeSpan.FromMinutes(5));
                }
                return lead;
            });
        }

        public async Task<List<LeadComparisonDto>> GetLeadsThatSalesTriedToDublicateByProject(List<int> ProjectIds, DateTime? startDate, DateTime? endDate)
        {
            return await _inner.GetLeadsThatSalesTriedToDublicateByProject(ProjectIds, startDate, endDate);
        }

        public async Task SaveChangesAsync()
        {
            await _inner.SaveChangesAsync();
        }

        public async Task<List<LeadDto>> SearchByPhoneNumber(string phoneNumber)
        {
            var cacheKey = $"Leads_{phoneNumber}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            return await GetOrSetLeadsAsync(cacheKey, () => _inner.SearchByPhoneNumber(phoneNumber), TimeSpan.FromMinutes(15));
        }

        public async Task UpdateAsync(UpdateLeadDto updateLeadDto)
        {
            await _inner.UpdateAsync(updateLeadDto);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);
        }

        public async Task UpdateLeadStatus(int leadId, Status status, CreateCommentDto notes)
        {
            await _inner.UpdateLeadStatus(leadId, status, notes);
            _cacheVersionManager.Invalidate(CacheGroups.Leads);
        }

        public async Task<List<LeadDto>> GetLeadsForSalesRep()
        {
            var user = await _employeeService.GetCurrentUserAsync();
            var cacheKey = $"LeadsForSalesRep_{user.Id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            return await GetOrSetLeadsAsync(cacheKey, () => _inner.GetLeadsForSalesRep(), TimeSpan.FromMinutes(5));
        }

        public async Task<List<LeadDto>> GetLeadsForTeamLeader()
        {
            var user = await _employeeService.GetCurrentUserAsync();
            var cacheKey = $"LeadsForTeamLeader_{user.Id}_v{_cacheVersionManager.GetVersion(CacheGroups.Leads)}";
            return await GetOrSetLeadsAsync(cacheKey, () => _inner.GetLeadsForTeamLeader(), TimeSpan.FromMinutes(5));
        }

        private string GenerateFilterCacheKey(LeadFilterDto filter)
        {
            return string.Join("_",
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
        }
    }
}
