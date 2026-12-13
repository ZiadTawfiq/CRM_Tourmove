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
        private readonly ICacheVersionManager cacheVersionManager; 
        public CachingLeadService(ILeadService inner, IMemoryCache cache , ICacheVersionManager cacheVersionManager)
        {
            _inner = inner;
            _cache = cache;
            this.cacheVersionManager = cacheVersionManager;
        }

        public async Task AssignLeadsToSalesRep(List<int> leadIds, string salesRepId)
        {   // No need to cache this method, as it modifies the state of the leads and should be executed directly on the underlying service.
            await _inner.AssignLeadsToSalesRep(leadIds, salesRepId);

        }

        public async Task<LeadDto> CreateAsync(CreateLeadDto createLeadDto, int groupId)
        {
            // no need to cache this method, as it modifies the state of the leads and should be executed directly on the underlying service.
            var lead = await _inner.CreateAsync(createLeadDto, groupId);
            cacheVersionManager.Invalidate(CacheGroups.Leads); 
            return lead;
        }

        public async Task DeleteAsync(int id)
        {
            var cache_key = $"lead_{id}";   
            await _inner.DeleteAsync(id);
            _cache.Remove(cache_key); // Invalidate the cache for the deleted lead


        }

        public async Task<List<LeadDto>> FilterLeads(LeadFilterDto filterDto)
        {
           var cache_key = $"filter_{filterDto.GetHashCode()}"; // Create a unique cache key based on the filter criteria
            if (_cache.TryGetValue(cache_key, out List<LeadDto> cachedLeads))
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
            var cache_key = "all_leads"; // Create a unique
            if (!_cache.TryGetValue(cache_key, out IEnumerable<LeadDto> cachedLeads))
            {
                cachedLeads = await _inner.GetAllAsync();
                _cache.Set(cache_key, cachedLeads, TimeSpan.FromMinutes(5));
            }
            return cachedLeads;
        }

        public async Task<LeadDto?> GetByIdAsync(int id)
        {
          
            var cache_key = $"lead_{id}";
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

        public Task<bool> GetLeadsForSalesRep(string phoneNumber)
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
            var cacheKey = $"lead{updateLeadDto.Id}";

            await _inner.UpdateAsync(updateLeadDto);

            _cache.Remove(cacheKey); 
        }

        public async Task UpdateLeadStatus(int leadId, Status status, CreateCommentDto notes)
        {
            var cacheKey = $"lead{leadId}";

            await _inner.UpdateLeadStatus(leadId, status, notes); 

            _cache.Remove(cacheKey);
        }
    }
}
