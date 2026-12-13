using CustomerRelationshipManagement.Dtos;

namespace CustomerRelationshipManagement.Sevices
{
    public interface IleadHistoryService
    {
        Task CreateChangeHistory(CreateLeadHistoryDto dto);
        Task CreateChangeHistories(List<CreateLeadHistoryDto> dtos); 
        Task<List<LeadHistoryDto>> GetLeadHistoryDtoAsync(int id);
    }
}
