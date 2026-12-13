using CustomerRelationshipManagement.Entities;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion.Internal;

namespace CustomerRelationshipManagement.Dtos
{
    public class LeadHistoryDto
    {
        public int Id { get; set; }
        public LeadHistoryAction Action { get; set; }
        public string? PropertyName { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string? OldValueDisplay { get; set; }
        public string? NewValueDisplay { get; set; }
        public string ChangedByEmployeeId { get; set; } = null!;
        public string? ChangedByName { get; set; }
        public DateTime ChangedAt { get; set; }
    }
    public class CreateLeadHistoryDto
    {
        public int LeadId { get; set; }
        public string? PropetyName { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public LeadHistoryAction Action { get; set; }


    }
}
