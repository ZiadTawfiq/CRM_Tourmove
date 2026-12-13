using CustomerRelationshipManagement.Design;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Repositories;

namespace CustomerRelationshipManagement.Sevices
{
    public class GroupAssignmentService(
        IGroupRepository groupRepository,
        IEmployeeService employeeService,
        IUnitOfWork unitOfWork) : IGroupAssignmentService
    {
        public async Task AssignSalesRepsToGroupAsync(int groupId, List<string> salesRepIds)
        {
            var group = await groupRepository.GetByIdAsync(groupId)
                ?? throw new ArgumentException($"Group with ID {groupId} not found.");

            foreach (var salesRepId in salesRepIds.Distinct())
            {
                var employee = await employeeService.GetByIdAsync(salesRepId)
                    ?? throw new ArgumentException($"Employee with ID {salesRepId} not found.");

                if (employee.Role != Role.SalesRep)
                    throw new InvalidOperationException($"Employee '{employee.FullName}' is not a SalesRep.");

                if (!group.EmployeesIds.Contains(employee.Id))
                    group.EmployeesIds.Add(employee.Id);
            }

            await unitOfWork.SaveChangesAsync();
        }

        public async Task AssignTeamLeadersToGroupAsync(int groupId, List<string> teamLeaderIds)
        {
            var group = await groupRepository.GetByIdAsync(groupId)
                ?? throw new ArgumentException($"Group with ID {groupId} not found.");

            foreach (var teamLeaderId in teamLeaderIds.Distinct())
            {
                var employee = await employeeService.GetByIdAsync(teamLeaderId)
                    ?? throw new ArgumentException($"Employee with ID {teamLeaderId} not found.");

                if (employee.Role != Role.TeamLeader)
                    throw new InvalidOperationException($"Employee '{employee.FullName}' is not a TeamLeader.");

                if (!group.TeamLeadersIds.Contains(employee.Id))
                    group.TeamLeadersIds.Add(employee.Id);
            }

            await unitOfWork.SaveChangesAsync();
        }
    }
}
