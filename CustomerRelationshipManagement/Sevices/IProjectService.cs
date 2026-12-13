using CustomerRelationshipManagement.Dtos;

namespace CustomerRelationshipManagement.Sevices
{
    public interface IProjectService
    {
        Task<IEnumerable<ProjectDto>> GetAllAsync();
        Task<ProjectDto?> GetByIdAsync(int id);
        Task<List<EmployeeDto>> GetEmployeesByProjectIdAsync(int projectId);
        Task<ProjectDto> CreateAsync(CreateProjectDto createProjectDto);
        Task UpdateAsync(UpdateProjectDto updateProjectDto);
        Task DeleteAsync(int id);
    }
}
