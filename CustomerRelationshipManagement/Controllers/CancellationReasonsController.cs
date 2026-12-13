using CustomerRelationshipManagement.Data;
using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/cancellation-reasons")]
    [Authorize]
    public class CancellationReasonsController(AppDbContext dbContext) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CancellationReasonDto>>> GetAll()
        {
            var items = await dbContext.Set<CancellationReason>()
                .AsNoTracking()
                .Select(c => new CancellationReasonDto { Id = c.Id, Reason = c.Reason })
                .ToListAsync();
            return Ok(items);
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<CancellationReasonDto>> Create([FromBody] CreateCancellationReasonDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Reason))
                return BadRequest(new { message = "يرجى إدخال سبب الإلغاء." });

            var entity = new CancellationReason { Reason = dto.Reason.Trim() };
            dbContext.Set<CancellationReason>().Add(entity);
            await dbContext.SaveChangesAsync();

            return Ok(new CancellationReasonDto { Id = entity.Id, Reason = entity.Reason });
        }

        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update([FromBody] UpdateCancellationReasonDto dto)
        {
            var entity = await dbContext.Set<CancellationReason>().FindAsync(dto.Id);
            if (entity == null) return NotFound();

            entity.Reason = dto.Reason.Trim();
            await dbContext.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var entity = await dbContext.Set<CancellationReason>().FindAsync(id);
            if (entity == null) return NotFound();

            dbContext.Set<CancellationReason>().Remove(entity);
            await dbContext.SaveChangesAsync();
            return NoContent();
        }
    }
}
