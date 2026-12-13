public class DuplicateAttemptDto
{
    public int Id { get; set; }
    public string AttemptedByEmployeeId { get; set; } = string.Empty;
    public string? AttemptedByName { get; set; }
    public string? AttemptedByRole { get; set; }
    public string? AttemptedName { get; set; }
    public string? AttemptedPhoneNumber { get; set; }
    public string? AttemptedProjectName { get; set; }
    public int? AttemptedChannelId { get; set; }
    public string? AttemptedChannelName { get; set; }
    public decimal? AttemptedBudget { get; set; }
    public string? AttemptedTypeLead { get; set; }
    public string? AttemptedAssignedEmployeeId { get; set; }
    public string? AttemptedAssignedEmployeeName { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public int? DuplicateLeadId { get; set; }
}

public class PendingDuplicateDto
{
    public int Id { get; set; }
    public int LeadId { get; set; }
    public string LeadName { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string? ProjectName { get; set; }
    public int? ChannelId { get; set; }
    public string? ChannelName { get; set; }
    public string? CurrentEmployeeId { get; set; }
    public string? CurrentEmployeeName { get; set; }
    public DateTime LeadCreatedAt { get; set; }
    public string AttemptedByEmployeeId { get; set; } = string.Empty;
    public string? AttemptedByName { get; set; }
    public string? AttemptedByRole { get; set; }
    public string? AttemptedAssignedEmployeeId { get; set; }
    public string? AttemptedAssignedEmployeeName { get; set; }
    public DateTime CreatedAt { get; set; }
    public int AttemptsCount { get; set; }
    public List<DuplicateAttemptDto> Attempts { get; set; } = new List<DuplicateAttemptDto>();
}