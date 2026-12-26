using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Pagination;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class LeadsController(ILeadService leadService) : ControllerBase
    {
        [HttpGet]
        [Authorize(Roles ="Admin")]
        public async Task<ActionResult<IEnumerable<LeadDto>>> GetAll()
        {
            return Ok(await leadService.GetAllAsync());
        }

        [HttpGet("paged")]
        public async Task<ActionResult<PagedResult<LeadDto>>> GetPaged(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10)
        {
            return Ok(await leadService.GetPagedAsync(pageNumber, pageSize));
        }

        [HttpGet("{id:int}")]
        [Authorize(Roles = "Admin,TeamLeader")]
        public async Task<ActionResult<LeadDto>> GetById(int id)
        {
            var lead = await leadService.GetByIdAsync(id);
            if (lead == null) return NotFound();
            return Ok(lead);
        }

        [HttpPost]
        public async Task<ActionResult<LeadDto>> Create([FromBody] CreateLeadDto createLeadDto, [FromQuery] int groupId)
        {
            var created = await leadService.CreateAsync(createLeadDto, groupId);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut]
        public async Task<IActionResult> Update([FromBody] UpdateLeadDto updateLeadDto)
        {
            await leadService.UpdateAsync(updateLeadDto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            await leadService.DeleteAsync(id);
            return NoContent();
        }

        [HttpPost("assign")]
        [Authorize(Roles = "Admin,TeamLeader")]
        public async Task<IActionResult> AssignLeads([FromQuery] string salesRepId, [FromBody] List<int> leadIds)
        {
            await leadService.AssignLeadsToSalesRep(leadIds, salesRepId);
            return NoContent();
        }

        [HttpPost("filter")]
        public async Task<ActionResult<List<LeadDto>>> Filter([FromBody] LeadFilterDto filterDto)
        {
            return Ok(await leadService.FilterLeads(filterDto));
        }

        [HttpGet("search")]
        public async Task<ActionResult<List<LeadDto>>> SearchByPhone([FromQuery] string phoneNumber)
        {
            return Ok(await leadService.SearchByPhoneNumber(phoneNumber));
        }

        [HttpPost("duplicates-by-project")]
        [Authorize(Roles = "Admin,TeamLeader")]
        public async Task<ActionResult<List<LeadComparisonDto>>> GetDuplicatesByProject(
            [FromBody] List<int> projectIds,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            return Ok(await leadService.GetLeadsThatSalesTriedToDublicateByProject(projectIds, startDate, endDate));
        }

        [HttpPut("{leadId:int}/status")]
        public async Task<IActionResult> UpdateStatus(int leadId, [FromQuery] Status status, [FromBody] CreateCommentDto notes)
        {
            await leadService.UpdateLeadStatus(leadId, status, notes);
            return NoContent();
        }
        [HttpGet]
        [Authorize(Roles = "SalesRep")]
        [Route("for-sales-rep")]
        public async Task<ActionResult<List<LeadDto>>> GetLeadsForSalesRep()
        {
            return Ok(await leadService.GetLeadsForSalesRep());
        }
        [HttpGet]
        [Authorize(Roles = "TeamLeader")]
        [Route("for-team-leader")]
        public async Task<ActionResult<List<LeadDto>>> GetLeadsForTeamLeader()
        {
            return Ok(await leadService.GetLeadsForTeamLeader());
        }

    }
}
