using CustomerRelationshipManagement.Data;
using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using Microsoft.EntityFrameworkCore;

namespace CustomerRelationshipManagement.Repositories
{
    public class ProjectRepository(AppDbContext dbContext) : IProjectRepository
    {
        public async Task<bool> CheckExistenceProject(int projectId)
        {
            return await dbContext.Projects
                .AnyAsync(p => p.Id == projectId);
        }

        public async Task CreateAsync(Project project)
        {
            dbContext.Projects.Add(project);
            await dbContext.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var existingProject = await dbContext.Projects.FindAsync(id);
            if (existingProject == null)
            {
                throw new KeyNotFoundException($"Project with id {id} not found!");
            }
            dbContext.Projects.Remove(existingProject);
            await dbContext.SaveChangesAsync();
        }

        public async Task<IEnumerable<Project>> GetAllAsync()
        {
            return await dbContext.Projects
                .Include(p => p.Group)
                .ToListAsync();
        }

        public async Task<Project?> GetByIdAsync(int id)
        {
            var project = await dbContext.Projects
                .Include(p => p.Group)
                .FirstOrDefaultAsync(_ => _.Id == id);
            if (project is null)
            {
                throw new KeyNotFoundException($"Project with id {id} not found");
            }
            return project;
        }

        public async Task<IEnumerable<Project>> GetProjectsByGroupIdAsync(int groupId)
        {
            var projects = await dbContext.Projects
                .Where(p => p.GroupId == groupId)
                .ToListAsync();
            return projects;
        }

        public async Task<List<Employee>> GetEmployeesByProjectIdAsync(int projectId)
        {
            var project = await dbContext.Projects
                .Include(p => p.Group)
                .FirstOrDefaultAsync(p => p.Id == projectId);

            if (project?.Group == null)
                return new List<Employee>();

            var memberIds = project.Group.EmployeesIds
                .Concat(project.Group.TeamLeadersIds)
                .Distinct()
                .ToList();

            return await dbContext.Users
                .Where(e => memberIds.Contains(e.Id) || e.GroupId == project.GroupId)
                .ToListAsync();
        }

        public async Task UpdateAsync(UpdateProjectDto updateProjectDto)
        {
            var existingProject = await dbContext.Projects.FindAsync(updateProjectDto.Id);
            if (existingProject is null)
            {
                throw new KeyNotFoundException($"Project with id {updateProjectDto.Id} not found");
            }

            existingProject.Name = updateProjectDto.Name;

            await dbContext.SaveChangesAsync();
        }
    }
}
