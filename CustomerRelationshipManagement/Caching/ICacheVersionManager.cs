namespace CustomerRelationshipManagement.Caching
{
    public interface ICacheVersionManager
    {
        long GetVersion(string group);

        void Invalidate(string group);
    }
}
