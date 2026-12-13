namespace CustomerRelationshipManagement.Dtos
{
    public class ProjectDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public int LeadsCount { get; set; }
        public int EmployeesCount { get; set; }
        public int? GroupId { get; set; }
        public string? GroupName { get; set; }
        public List<string> TeamLeadersIds { get; set; } = new List<string>();
        public List<string> EmployeesIds { get; set; } = new List<string>();
    }

    public class CreateProjectDto
    {
        public string Name { get; set; } = string.Empty;
        public int? GroupId { get; set; }
    }

    public class UpdateProjectDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public int? GroupId { get; set; }
    }
}
