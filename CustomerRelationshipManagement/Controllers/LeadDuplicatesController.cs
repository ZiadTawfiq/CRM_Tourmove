using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/lead-duplicates")]
    [Authorize]
    public class LeadDuplicatesController(IleadDuplicateService leadDuplicateService) : ControllerBase
    {
        [HttpPost("{leadId:int}")]
        public async Task<ActionResult<int>> DuplicateLead(int leadId)
        {
            return Ok(await leadDuplicateService.DuplicateLead(leadId));
        }

        [HttpGet("pending")]
        [Authorize(Roles = "Admin,TeamLeader")]
        public async Task<ActionResult<List<PendingDuplicateDto>>> GetPending()
        {
            return Ok(await leadDuplicateService.GetPendingDuplicatesForCurrentUserAsync());
        }

        [HttpPost("{duplicateLeadId:int}/review")]
        [Authorize(Roles = "Admin,TeamLeader")]
        public async Task<IActionResult> ReviewDuplicate(
            int duplicateLeadId,
            [FromQuery] DuplicateAction action,
            [FromQuery] string newSalesRepId,
            [FromQuery] int? channelId = null)
        {
            await leadDuplicateService.ReviewDuplicateLead(duplicateLeadId, action, newSalesRepId, channelId);
            return NoContent();
        }

        [HttpDelete("{duplicateLeadId:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteDuplicate(int duplicateLeadId)
        {
            await leadDuplicateService.DeleteDuplicateAsync(duplicateLeadId);
            return NoContent();
        }

        [HttpPost("by-projects")]
        [Authorize(Roles = "Admin,TeamLeader")]
        public async Task<ActionResult<List<LeadComparisonDto>>> ListByProjects(
            [FromBody] List<int> projectIds,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            return Ok(await leadDuplicateService.ListDuplicateLeadsByProjectIdsAsync(projectIds, startDate, endDate));
        }
    }
}
