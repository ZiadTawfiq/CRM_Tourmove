using System.Collections.Concurrent;

namespace CustomerRelationshipManagement.Caching
{
    public interface ISingleFlightService<T>
    {
        Task<T> ExecuteAsync(string key, Func<Task<T>> action);
    }

}
