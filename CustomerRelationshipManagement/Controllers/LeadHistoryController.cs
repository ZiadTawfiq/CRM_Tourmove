using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/lead-history")]
    [Authorize]
    public class LeadHistoryController(IleadHistoryService leadHistoryService) : ControllerBase
    {
        [HttpGet("{leadId:int}")]
        public async Task<ActionResult<List<LeadHistoryDto>>> GetByLeadId(int leadId)
        {
            return Ok(await leadHistoryService.GetLeadHistoryDtoAsync(leadId));
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateLeadHistoryDto dto)
        {
            await leadHistoryService.CreateChangeHistory(dto);
            return NoContent();
        }
    }
}
