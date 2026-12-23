using System.Collections.Concurrent;

namespace CustomerRelationshipManagement.Caching
{
    public class SingleFlightService<T> : ISingleFlightService<T>
    {
        private readonly ConcurrentDictionary<string, Lazy<Task<T>>> Tasks = new();


        public async Task<T> ExecuteAsync(string key, Func<Task<T>> action)
        {

            var lazyTask = Tasks.GetOrAdd(key, 
                _ => new Lazy<Task<T>>(action , LazyThreadSafetyMode.ExecutionAndPublication));

            try
            {
                return await lazyTask.Value;
            }
            finally
            {
                // Remove only this lazyTask instance from the dictionary after completion
                Tasks.TryRemove(new KeyValuePair<string, Lazy<Task<T>>>(key, lazyTask));
            }

        }

      
    }
}