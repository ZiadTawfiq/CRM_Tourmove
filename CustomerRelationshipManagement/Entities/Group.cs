namespace CustomerRelationshipManagement.Entities
{
    public class Group
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public List<Project> Projects { get; set; } = new List<Project>();
        public ICollection<LeadGroup> LeadGroups { get; set; }
                = new List<LeadGroup>();
        public List<string> EmployeesIds { get; set; } = new List<string>(); 
        public List<string>TeamLeadersIds { get; set; } = new List<string>();
    }
}
