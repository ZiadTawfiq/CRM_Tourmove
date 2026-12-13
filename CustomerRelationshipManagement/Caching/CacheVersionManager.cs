using System.Collections.Concurrent;

namespace CustomerRelationshipManagement.Caching
{
    public class CacheVersionManager : ICacheVersionManager
    {
        private readonly ConcurrentDictionary<string, long> _cacheVersions = new ConcurrentDictionary<string, long>();

        public long GetVersion(string group)
        {
            return _cacheVersions.GetOrAdd(group, 1); 
        }

        public void Invalidate(string group)
        {
            _cacheVersions.AddOrUpdate(group, 1, (key, oldValue) => oldValue + 1); 
        }
    }
}
