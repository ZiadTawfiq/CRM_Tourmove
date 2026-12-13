using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Repositories;
using Microsoft.EntityFrameworkCore.Query;

namespace CustomerRelationshipManagement.Sevices
{
    public class LeadHistoryService(IleadHistoryRepository LeadHistoryRep , IEmployeeService employeeService) : IleadHistoryService
    {
        public async Task CreateChangeHistory(CreateLeadHistoryDto dto)
        {
            var currentUser = await employeeService.GetCurrentUserAsync();
            var leadHistory = new LeadHistory
            {
                Action = dto.Action,
                PropertyName = dto.PropetyName,
                ChangedByEmployeeId = currentUser.Id,
                OldValue = dto.OldValue,
                NewValue = dto.NewValue,
                LeadId = dto.LeadId,
                ChangedAt = DateTime.UtcNow
            };
            await LeadHistoryRep.CreateChangeHistory(leadHistory);
        }

        public async Task<List<LeadHistoryDto>> GetLeadHistoryDtoAsync(int leadid)
        {
            var leadHistoryies = await LeadHistoryRep.GetLeadHistoryAsync(leadid);
            var employees = await employeeService.GetAllAsync();
            var employeeNames = employees.ToDictionary(e => e.Id, e => e.FullName);

            return leadHistoryies.Select(h => MapToDto(h, employeeNames)).ToList();
        }

        private static LeadHistoryDto MapToDto(LeadHistory leadHistory, Dictionary<string, string> employeeNames)
        {
            string? ResolveValue(string? val)
            {
                if (string.IsNullOrWhiteSpace(val)) return null;
                if ((leadHistory.PropertyName == "EmployeeId" || leadHistory.PropertyName == "DuplicateAssign") && employeeNames.TryGetValue(val, out var empName))
                    return empName;
                return val;
            }

            return new LeadHistoryDto
            {
                Id = leadHistory.Id,
                Action = leadHistory.Action,
                PropertyName = leadHistory.PropertyName,
                OldValue = leadHistory.OldValue,
                NewValue = leadHistory.NewValue,
                OldValueDisplay = ResolveValue(leadHistory.OldValue),
                NewValueDisplay = ResolveValue(leadHistory.NewValue),
                ChangedAt = DateTime.SpecifyKind(leadHistory.ChangedAt, DateTimeKind.Utc),
                ChangedByEmployeeId = leadHistory.ChangedByEmployeeId,
                ChangedByName = leadHistory.ChangedByEmployee?.Name
                    ?? (employeeNames.TryGetValue(leadHistory.ChangedByEmployeeId, out var changedBy) ? changedBy : null)
            };
        }

        public async Task CreateChangeHistories(List<CreateLeadHistoryDto> dtos)
        {
            if (dtos.Count == 0) return;
            var currentUser = await employeeService.GetCurrentUserAsync();
            var Histories = new List<LeadHistory>();
            foreach (var dto in dtos)
            {
                var leadHistory = new LeadHistory
                {
                    Action = dto.Action,
                    ChangedByEmployeeId = currentUser.Id,
                    OldValue = dto.OldValue,
                    NewValue = dto.NewValue,
                    LeadId = dto.LeadId,
                    ChangedAt = DateTime.UtcNow,
                    PropertyName = dto.PropetyName
                };
                Histories.Add(leadHistory);
            }
            await LeadHistoryRep.CreateChangeHistories(Histories);
        }
    }
}
