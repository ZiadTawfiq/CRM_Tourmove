namespace CustomerRelationshipManagement.Pagination
{
    public class PagedResult<T>
    {
        public int TotalPages { get; set; }
        public int TotalItems { get; set; }
        public IEnumerable<T> Items { get; set; } = new List<T>();

    }
}
