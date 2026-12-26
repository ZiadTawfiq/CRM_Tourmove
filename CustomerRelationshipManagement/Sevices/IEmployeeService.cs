using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Pagination;

namespace CustomerRelationshipManagement.Sevices
{
    public interface IEmployeeService
    {
        Task<IEnumerable<EmployeeDto>> GetAllAsync();
        Task<PagedResult<EmployeeDto>> GetPagedAsync( int pageNumber, int pageSize );
        Task<EmployeeDto?> GetByIdAsync(string id);
        Task<EmployeeDto> CreateAsync(CreateEmployeeDto createEmployeeDto);
        Task UpdateAsync(UpdateEmployeeDto updateEmployeeDto);
        Task DeleteAsync(string id);
        Task<IEnumerable<EmployeeDto>> GetByRoleAsync(Role role);
        Task<EmployeeDto> GetCurrentUserAsync();
    }
}
