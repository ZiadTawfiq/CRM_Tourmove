using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class GroupsController(IGroupService groupService, IGroupAssignmentService groupAssignmentService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<GroupDto>>> GetAll()
        {
            return Ok(await groupService.GetAllAsync());
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<GroupDto>> GetById(int id)
        {
            return Ok(await groupService.GetByIdAsync(id));
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create([FromBody] CreateGroupDto createGroupDto)
        {
            await groupService.CreateAsync(createGroupDto);
            return NoContent();
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateGroupDto updateGroupDto)
        {
            await groupService.UpdateAsync(id, updateGroupDto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            await groupService.DeleteAsync(id);
            return NoContent();
        }

        [HttpPost("{groupId:int}/projects/{projectId:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AddProject(int groupId, int projectId)
        {
            await groupService.AddProjectToGroup(groupId, projectId);
            return NoContent();
        }

        [HttpDelete("{groupId:int}/projects/{projectId:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RemoveProject(int groupId, int projectId)
        {
            await groupService.RemoveProjectFromGroup(groupId, projectId);
            return NoContent();
        }

        [HttpPost("{groupId:int}/team-leaders")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AssignTeamLeaders(int groupId, [FromBody] List<string> teamLeaderIds)
        {
            await groupAssignmentService.AssignTeamLeadersToGroupAsync(groupId, teamLeaderIds);
            return NoContent();
        }

        [HttpPost("{groupId:int}/sales-reps")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AssignSalesReps(int groupId, [FromBody] List<string> salesRepIds)
        {
            await groupAssignmentService.AssignSalesRepsToGroupAsync(groupId, salesRepIds);
            return NoContent();
        }
    }
}
